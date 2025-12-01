import amqp from "amqplib";

import { ExchangePerilDirect, PauseKey } from "../internal/routing/routing.js";
import { clientWelcome } from "../internal/gamelogic/gamelogic.js";
import { declareAndBind } from "../internal/pubsub/pubsub.js";

async function main() {
  console.log("Starting Peril client...");

  const connectionString = "amqp://guest:guest@localhost:5672/";
  const conn = await amqp.connect(connectionString);
  const username = await clientWelcome();

  await declareAndBind(
    conn,
    ExchangePerilDirect,
    `${PauseKey}.${username}`,
    PauseKey,
    "transient",
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
