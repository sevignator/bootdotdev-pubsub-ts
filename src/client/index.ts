import amqp from "amqplib";

import {
  clientWelcome,
  commandStatus,
  getInput,
  printClientHelp,
  printQuit,
} from "../internal/gamelogic/gamelogic.js";
import {
  GameState,
  type PlayingState,
} from "../internal/gamelogic/gamestate.js";
import { commandMove } from "../internal/gamelogic/move.js";
import { handlePause } from "../internal/gamelogic/pause.js";
import { commandSpawn } from "../internal/gamelogic/spawn.js";
import { declareAndBind, subscribeJSON } from "../internal/pubsub/pubsub.js";
import { ExchangePerilDirect, PauseKey } from "../internal/routing/routing.js";

async function main() {
  console.log("Starting Peril client...");

  const connectionString = "amqp://guest:guest@localhost:5672/";
  const conn = await amqp.connect(connectionString);
  const username = await clientWelcome();

  const gameState = new GameState(username);

  await subscribeJSON(
    conn,
    ExchangePerilDirect,
    `${PauseKey}.${username}`,
    PauseKey,
    "transient",
    handlerPause(gameState),
  );

  while (true) {
    const input = await getInput();

    switch (input[0]) {
      case "spawn": {
        try {
          commandSpawn(gameState, input);
        } catch (e) {
          if (e instanceof Error) {
            console.log(e.message);
          }
        }
        break;
      }
      case "move": {
        try {
          commandMove(gameState, input);
        } catch (e) {
          if (e instanceof Error) {
            console.log(e.message);
          }
        }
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
        process.exit();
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

function handlerPause(gs: GameState): (ps: PlayingState) => void {
  return (playingState) => {
    handlePause(gs, playingState);
    process.stdout.write("> ");
  };
}
