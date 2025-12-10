import amqp from "amqplib";
import { declareAndBind } from "./bind.js";
import { type AckType, type SimpleQueueType } from "./types.js";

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
