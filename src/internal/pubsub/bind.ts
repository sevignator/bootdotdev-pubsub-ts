import amqp from "amqplib";
import { ExchangePerilDeadLetter } from "../routing/routing.js";
import { type SimpleQueueType } from "./types.js";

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
