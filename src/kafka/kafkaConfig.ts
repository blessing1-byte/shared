import { Kafka, logLevel, type KafkaConfig } from "kafkajs";

export function createKafkaClient(
  KAFKA_BROKERS: string[],
  clientId: string,
  config: Partial<KafkaConfig> = {},
) {
  //turn to array -> trim whitespace -> remove invalid elements
  const brokers = (KAFKA_BROKERS || "localhost:9092")
    .flatMap((broker) => broker.split(",")) //split is a string fn that will chop the strings into array elements anywhere it finds a comma
    .map((broker) => broker.trim())
    .filter(Boolean);

  if (brokers.length === 0) {
    throw new Error("KAFKA_BROKERS was not set in env");
  }

  return new Kafka({
    clientId,
    brokers,
    logLevel: logLevel.ERROR,
    retry: {
      retries: 8,
    },
    ...config,
  });
}
