// this file represents the main engine script that copy and transfers the file from the pre existing db to the new stand-alone db
import type { PoolClient } from "pg";
import { logger } from "../logger/logger.js";
import { createMigratePool } from "./migrations/migrationConnection.js";

//get connections of old db and new db

export async function verifyMigration<
  T extends Record<string, unknown> & { id: string },
>(
  oldClient: PoolClient,
  newClient: PoolClient,
  table: string,
  newTable: string,
  compareFields: (oldRecord: T, newRecord: T) => boolean,
): Promise<boolean> {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(table)) {
    throw new Error("Invalid table name");
  }

  const oldResult = await oldClient.query<T>(`SELECT * FROM "${table}"`);

  const newResult = await newClient.query<T>(`SELECT * FROM "${table}"`);

  const oldRecords = oldResult.rows;
  const newRecords = newResult.rows;

  if (oldRecords.length !== newRecords.length) {
    logger.error(
      `Migration count mismatch: old=${oldRecords.length}, new=${newRecords.length}`,
    );

    return false;
  }

  const recordsMap = new Map<string, T>(
    newRecords.map((record): [string, T] => [record.id, record]),
  );

  for (const oldRecord of oldRecords) {
    const newRecord = recordsMap.get(oldRecord.id);

    if (!newRecord) {
      throw new Error(`Record missing in new database: ${oldRecord.id}`);
    }

    if (!compareFields(oldRecord, newRecord)) {
      throw new Error(`Migration data mismatch for ID: ${oldRecord.id}`);
    }
  }

  logger.info(`Successfully verified migration for table: ${table}`);

  return true;
}

interface MigrationConfig<T extends Record<string, unknown> & { id: string }> {
  oldTable: string;
  newTable: string;
  columns: string[];
  conflictColumn: string;
  updateColumns: string[];
  DatabaseUrl: string;
  Old_database_url: string;
  compareFields: (oldRecord: T, newRecord: T) => boolean;
}

export async function transferData<
  T extends Record<string, unknown> & { id: string },
>({
  oldTable,
  newTable,
  columns,
  conflictColumn,
  updateColumns,
  DatabaseUrl,
  Old_database_url,
  compareFields,
}: MigrationConfig<T>): Promise<number> {
  // Validate table and column identifiers
  const identifiers = [
    oldTable,
    newTable,
    ...columns,
    conflictColumn,
    ...updateColumns,
  ];

  for (const identifier of identifiers) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(identifier)) {
      throw new Error(`Invalid SQL identifier: ${identifier}`);
    }
  }

  // Validate migration configuration
  if (
    columns.length === 0 ||
    !columns.includes(conflictColumn) ||
    updateColumns.some((column) => !columns.includes(column)) ||
    new Set(columns).size !== columns.length
  ) {
    throw new Error("Invalid migration column configuration");
  }

  const connections = createMigratePool(DatabaseUrl, Old_database_url);

  const oldPool = connections.oldConnection;
  const newPool = connections.newConnection;

  let oldClient: PoolClient | null = null;
  let newClient: PoolClient | null = null;

  let oldTransactionStarted = false;
  let newTransactionStarted = false;

  try {
    oldClient = await oldPool.connect();
    newClient = await newPool.connect();

    // Start old database read-only transaction
    await oldClient.query(
      "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY",
    );
    oldTransactionStarted = true;

    // Start new database transaction
    await newClient.query("BEGIN");
    newTransactionStarted = true;

    // Extract records from old database
    const columnList = columns.map((column) => `"${column}"`).join(", ");

    const result = await oldClient.query<T>(
      `SELECT ${columnList} FROM "${oldTable}"`,
    );

    const oldRecords = result.rows;

    // Batch configuration
    const BATCH_SIZE = 500;
    const columnCount = columns.length;

    // Transfer records in batches
    for (let start = 0; start < oldRecords.length; start += BATCH_SIZE) {
      const batch = oldRecords.slice(start, start + BATCH_SIZE);

      // Generate SQL placeholders
      const placeholders = batch.map((_, index) => {
        const offset = index * columnCount;

        return `(${columns
          .map((_, columnIndex) => `$${offset + columnIndex + 1}`)
          .join(", ")})`;
      });

      // Flatten records into parameter values
      const values = batch.flatMap((record) =>
        columns.map((column) => record[column]),
      );

      // Handle existing records to do update
      const updateQuery =
        updateColumns.length > 0 ?
          `DO UPDATE SET ${updateColumns
            .map((column) => `"${column}" = EXCLUDED."${column}"`)
            .join(", ")}`
        : "DO NOTHING";

      // Insert records into new database
      await newClient.query(
        `INSERT INTO "${newTable}" (${columnList})
         VALUES ${placeholders.join(", ")}
         ON CONFLICT ("${conflictColumn}") ${updateQuery}`,
        values,
      );
    }

    // Verify migrated records before committing
    const isVerified = await verifyMigration<T>(
      oldClient,
      newClient,
      oldTable,
      newTable,
      compareFields,
    );

    if (!isVerified) {
      throw new Error(`Migration verification failed for table: ${newTable}`);
    }

    // Commit destination transaction
    await newClient.query("COMMIT");
    newTransactionStarted = false;

    // End source read-only transaction
    await oldClient.query("COMMIT");
    oldTransactionStarted = false;

    logger.info(
      `Successfully migrated and verified ${oldRecords.length} records from ${oldTable} to ${newTable}`,
    );

    return oldRecords.length;
  } catch (error) {
    // Rollback destination if migration fails
    if (newClient && newTransactionStarted) {
      await newClient.query("ROLLBACK");
      newTransactionStarted = false;
    }

    // Close source read-only transaction
    if (oldClient && oldTransactionStarted) {
      await oldClient.query("ROLLBACK");
      oldTransactionStarted = false;
    }

    throw error;
  } finally {
    // Release acquired clients
    oldClient?.release();
    newClient?.release();

    // Close pools created by this function
    await Promise.all([oldPool.end(), newPool.end()]);
  }
}

/*
Create a verification function
Create a separate function called verifyUserMigration().

It should:
1. Query the old database for the total number of users.
2. Query the new database for the total number of users.
3. Compare both counts.
4. Return a result indicating whether they match.
*/
