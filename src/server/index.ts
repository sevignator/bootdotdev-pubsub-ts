import amqp from "amqplib";

import {
  getInput,
  printQuit,
  printServerHelp,
} from "../internal/gamelogic/gamelogic.js";
import { type PlayingState } from "../internal/gamelogic/gamestate.js";
import { publishJSON } from "../internal/pubsub/publish.js";
import { declareAndBind } from "../internal/pubsub/bind.js";
import {
  ExchangePerilDirect,
  ExchangePerilTopic,
  GameLogSlug,
  PauseKey,
} from "../internal/routing/routing.js";

async function main() {
  console.log("Starting Peril server...");
  printServerHelp();

  const connectionString = "amqp://guest:guest@localhost:5672/";
  const conn = await amqp.connect(connectionString);
  const channel = await conn.createConfirmChannel();

  process.on("SIGINT", () => {
    console.log("Shutting down the connection.");
  });

  await declareAndBind(
    conn,
    ExchangePerilTopic,
    GameLogSlug,
    PauseKey,
    "durable",
  );

  console.log("The connection was successful!");

  while (true) {
    const input = await getInput();

    const playingState: PlayingState = {
      isPaused: true,
    };

    console.log(input[0]);

    switch (input[0]) {
      case "pause":
        console.log("Pausing the game");
        playingState.isPaused = true;
        break;
      case "resume":
        console.log("Resuming the game");
        playingState.isPaused = false;
        break;
      case "quit":
        printQuit();
        process.exit();
      case "help":
        printServerHelp();
        break;
      default:
        console.log("This command doesn't exist");
    }

    await publishJSON(channel, ExchangePerilDirect, PauseKey, playingState);
  }
}

main().catch(async (err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
