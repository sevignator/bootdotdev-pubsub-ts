import amqp from "amqplib";
import { ExchangePerilDeadLetter } from "../routing/routing.js";

export type SimpleQueueType = "durable" | "transient";
export type AckType = "Ack" | "NackRequeue" | "NackDiscard";

export async function publishJSON<T>(
  ch: amqp.ConfirmChannel,
  exchange: string,
  routingKey: string,
  value: T,
): Promise<void> {
  const json = JSON.stringify(value);
  const body = Buffer.from(json, "utf-8");

  ch.publish(exchange, routingKey, body, {
    contentType: "application/json",
    contentEncoding: "utf-8",
  });
}

export async function declareAndBind(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType,
): Promise<[amqp.Channel, amqp.Replies.AssertQueue]> {
  const channel = await conn.createChannel();
  const options: amqp.Options.AssertQueue = {
    durable: queueType === "durable",
    autoDelete: queueType === "transient",
    exclusive: queueType === "transient",
  };

  if (queueType === "transient") {
    options.arguments = {
      "x-dead-letter-exchange": ExchangePerilDeadLetter,
    };
  }

  const queue = await channel.assertQueue(queueName, options);

  await channel.bindQueue(queue.queue, exchange, key);

  return [channel, queue];
}

export async function subscribeJSON<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType, // an enum to represent "durable" or "transient"
  handler: (data: T) => Promise<AckType>,
): Promise<void> {
  const [channel, queue] = await declareAndBind(
    conn,
    exchange,
    queueName,
    key,
    queueType,
  );

  channel.consume(queue.queue, async (message: amqp.ConsumeMessage | null) => {
    if (!message) {
      return;
    }

    const content = JSON.parse(message.content.toString());
    const ackType = await handler(content);

    switch (ackType) {
      case "Ack":
        channel.ack(message);
        break;
      case "NackRequeue":
        channel.nack(message, false, true);
        break;
      case "NackDiscard":
        channel.nack(message, false, false);
        break;
    }

    console.log(ackType);
  });
}
