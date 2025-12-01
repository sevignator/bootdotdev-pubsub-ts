import amqp from "amqplib";

import { publishJSON } from "../internal/pubsub/pubsub.js";
import { ExchangePerilDirect, PauseKey } from "../internal/routing/routing.js";
import { type PlayingState } from "../internal/gamelogic/gamestate.js";

async function main() {
  console.log("Starting Peril server...");

  const connectionString = "amqp://guest:guest@localhost:5672/";
  const broker = await amqp.connect(connectionString);

  // Create a new confirm channel
  const channel = await broker.createConfirmChannel();
  const gameState: PlayingState = {
    isPaused: true,
  };
  await publishJSON(channel, ExchangePerilDirect, PauseKey, gameState);

  console.log("The connection was successful!");

  console.log(broker);

  process.on("SIGINT", () => {
    console.log("Shutting down the connection.");
  });
}

main().catch(async (err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
