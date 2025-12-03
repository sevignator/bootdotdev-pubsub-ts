import amqp from "amqplib";

import { type ArmyMove } from "../internal/gamelogic/gamedata.js";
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
import { commandMove, handleMove } from "../internal/gamelogic/move.js";
import { handlePause } from "../internal/gamelogic/pause.js";
import { commandSpawn } from "../internal/gamelogic/spawn.js";
import { publishJSON, subscribeJSON } from "../internal/pubsub/pubsub.js";
import {
  ExchangePerilDirect,
  ExchangePerilTopic,
  PauseKey,
} from "../internal/routing/routing.js";

async function main() {
  console.log("Starting Peril client...");

  const connectionString = "amqp://guest:guest@localhost:5672/";
  const conn = await amqp.connect(connectionString);
  const channel = await conn.createConfirmChannel();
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

  await subscribeJSON(
    conn,
    ExchangePerilTopic,
    `army_moves.${username}`,
    "army_moves.*",
    "transient",
    handlerMove(gameState),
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
          const move = commandMove(gameState, input);
          await publishJSON(
            channel,
            ExchangePerilTopic,
            `army_moves.${username}`,
            move,
          );
          console.log("The move was published successfully");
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

function handlerMove(gs: GameState): (move: ArmyMove) => void {
  return (move) => {
    handleMove(gs, move);
    process.stdout.write("> ");
  };
}
