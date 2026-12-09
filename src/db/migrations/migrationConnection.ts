//this file is responsible for migrating the old database record(table) of users in support-ticket-system db to its independent data base after expanding to a poly repo architecture
import { createPool } from "../pool.js";
import type { Pool } from "pg";

export function createMigratePool(
  DataBaseUrl: string,
  Old_database_url: string,
) {
  //get the db connection
  const DATABASE_URL = DataBaseUrl;
  const OLD_DATABASE_URL = Old_database_url;

  if (!DATABASE_URL) {
    throw new Error("Database Url is not set");
  }
  if (!OLD_DATABASE_URL) {
    throw new Error("OLD Database Url is not set");
  }
  // Migration connections (independent pools)
  const oldConnection: Pool = createPool(OLD_DATABASE_URL);
  const newConnection: Pool = createPool(DATABASE_URL);

  return {
    oldConnection,
    newConnection,
  };
}
