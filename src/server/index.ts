import amqp from "amqplib";

import { getInput, printServerHelp } from "../internal/gamelogic/gamelogic.js";
import { type PlayingState } from "../internal/gamelogic/gamestate.js";
import { declareAndBind, publishJSON } from "../internal/pubsub/pubsub.js";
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

    // Restart the loop if no input was provided
    if (input.length > 0 && input[0] !== "") {
      break;
    }

    const playingState: PlayingState = {
      isPaused: true,
    };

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
        console.log("Quitting the game");
        break;
      default:
        console.log("This command doesn't exist");
    }

    await publishJSON(channel, ExchangePerilDirect, PauseKey, playingState);
  }

  process.on("SIGINT", () => {
    console.log("Shutting down the connection.");
  });
}

main().catch(async (err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
