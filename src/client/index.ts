import amqp from "amqplib";

import {
  clientWelcome,
  commandStatus,
  getInput,
  printClientHelp,
  printQuit,
} from "../internal/gamelogic/gamelogic.js";
import { GameState } from "../internal/gamelogic/gamestate.js";
import { commandMove } from "../internal/gamelogic/move.js";
import { commandSpawn } from "../internal/gamelogic/spawn.js";
import { declareAndBind } from "../internal/pubsub/pubsub.js";
import { ExchangePerilDirect, PauseKey } from "../internal/routing/routing.js";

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

  const gameState = new GameState(username);

  while (true) {
    const input = await getInput();

    switch (input[0]) {
      case "spawn": {
        commandSpawn(gameState, input);
        break;
      }
      case "move": {
        commandMove(gameState, input);
        break;
      }
      case "status": {
        await commandStatus(gameState);
        break;
      }
      case "help": {
        printClientHelp();
        break;
      }
      case "spam": {
        console.log("Spamming not allowed yet!");
        break;
      }
      case "quit": {
        printQuit();
        break;
      }
      default: {
        console.log("This command doesn't exist");
      }
    }
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
