import amqp from "amqplib";
import { encode } from "@msgpack/msgpack";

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

  await ch.waitForConfirms();
}

export async function publishMsgPack<T>(
  ch: amqp.ConfirmChannel,
  exchange: string,
  routingKey: string,
  value: T,
): Promise<void> {
  const encoded: Uint8Array = encode(value);
  const body = Buffer.from(
    encoded.buffer,
    encoded.byteOffset,
    encoded.byteLength,
  );

  ch.publish(exchange, routingKey, body, {
    contentType: "application/x-msgpack",
  });

  await ch.waitForConfirms();
}
