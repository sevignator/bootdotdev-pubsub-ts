import amqp from "amqplib";
import { decode } from "@msgpack/msgpack";

import { declareAndBind } from "./bind.js";
import { type AckType, type SimpleQueueType } from "./types.js";

export async function subscribeJSON<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  routingKey: string,
  simpleQueueType: SimpleQueueType, // an enum to represent "durable" or "transient"
  handler: (data: T) => Promise<AckType>,
): Promise<void> {
  const unmarshaller = (buffer: Buffer) => {
    return JSON.parse(buffer.toString());
  };

  subscribe(
    conn,
    exchange,
    queueName,
    routingKey,
    simpleQueueType,
    handler,
    unmarshaller,
  );
}

export async function subscribeMsgPack<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  routingKey: string,
  simpleQueueType: SimpleQueueType, // an enum to represent "durable" or "transient"
  handler: (data: T) => Promise<AckType>,
): Promise<void> {
  const unmarshaller = (buffer: Buffer) => {
    return decode(buffer);
  };

  subscribe(
    conn,
    exchange,
    queueName,
    routingKey,
    simpleQueueType,
    handler,
    unmarshaller,
  );
}

export async function subscribe<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  routingKey: string,
  simpleQueueType: SimpleQueueType,
  handler: (data: T) => Promise<AckType> | AckType,
  unmarshaller: (data: Buffer) => T,
): Promise<void> {
  const [channel, queue] = await declareAndBind(
    conn,
    exchange,
    queueName,
    routingKey,
    simpleQueueType,
  );

  await channel.prefetch(10);

  channel.consume(queue.queue, async (message: amqp.ConsumeMessage | null) => {
    if (!message) {
      return;
    }

    const content = unmarshaller(message.content);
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
