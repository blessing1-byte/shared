import { IHeaders, Producer, RecordMetadata } from "kafkajs";
import { logger } from "../logger/logger.js";
import { createKafkaClient } from "./kafkaConfig.js";
//this creates the producer and also publishes the event to kafka

//configure the producer set up using the client id
export async function createProducer(
  KAFKA_BROKER: string[],
  clientId: string,
): Promise<Producer> {
  const kafka = createKafkaClient(KAFKA_BROKER, clientId);

  const producer = kafka.producer();

  await producer.connect();

  logger.info({ clientId }, "KAFKA PRODUCER SUCCESSFUL");

  return producer;
}

export async function publishJson(
  producer: Producer,
  topic: string,
  headers: IHeaders = {},
  payload: Record<string, any>,
  key?: string,
): Promise<RecordMetadata[]> {
  const result = await producer.send({
    topic,
    messages: [
      {
        headers,
        key: key ?? null,
        value: JSON.stringify(payload),
      },
    ],
  });
  logger.info({ topic, payload }, "kafka event published successfully");

  console.log(result);
  return result;
}

// JSON SERIALIZER
export async function publishJsonSafe(
  producer: Producer | null,
  topic: string,
  headers: IHeaders = {},
  payload: Record<string, any>,
  key?: string,
): Promise<void> {
  if (!producer) {
    logger.warn("producer is not ready");
    return;
  }

  try {
    await publishJson(producer, topic, headers, payload, key);
  } catch (error) {
    logger.error({ error, topic, payload }, " failed to publish event safely");
  }
}
