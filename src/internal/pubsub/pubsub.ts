import amqp from "amqplib";

type SimpleQueueType = "durable" | "transient";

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
  const queue = await channel.assertQueue(queueName, {
    durable: queueType === "durable",
    autoDelete: queueType === "transient",
    exclusive: queueType === "transient",
  });

  await channel.bindQueue(queue.queue, exchange, key);

  return [channel, queue];
}

export async function subscribeJSON<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType, // an enum to represent "durable" or "transient"
  handler: (data: T) => void,
): Promise<void> {
  const [channel, queue] = await declareAndBind(
    conn,
    exchange,
    queueName,
    key,
    queueType,
  );

  channel.consume(queue.queue, (message: amqp.ConsumeMessage | null) => {
    if (!message) {
      return;
    }

    const content = JSON.parse(message.content.toString());
    handler(content);
    channel.ack(message);
  });
}
