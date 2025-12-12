import amqp from "amqplib";

import {
  clientWelcome,
  commandStatus,
  getInput,
  getMaliciousLog,
  printClientHelp,
  printQuit,
} from "../internal/gamelogic/gamelogic.js";
import { GameState } from "../internal/gamelogic/gamestate.js";
import { commandMove } from "../internal/gamelogic/move.js";
import { commandSpawn } from "../internal/gamelogic/spawn.js";
import { publishJSON, publishMsgPack } from "../internal/pubsub/publish.js";
import { subscribeJSON } from "../internal/pubsub/subscribe.js";
import {
  ExchangePerilDirect,
  ExchangePerilTopic,
  PauseKey,
  WarRecognitionsPrefix,
} from "../internal/routing/routing.js";
import { handlerMove } from "./handlers/handlerMove.js";
import { handlerPause } from "./handlers/handlerPause.js";
import { handlerWar } from "./handlers/handlerWar.js";
import { type GameLog } from "../internal/gamelogic/logs.js";
import { GameLogSlug } from "../internal/routing/routing.js";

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
    handlerMove(gameState, channel, username),
  );

  await subscribeJSON(
    conn,
    ExchangePerilTopic,
    WarRecognitionsPrefix,
    `${WarRecognitionsPrefix}.*`,
    "durable",
    handlerWar(gameState, channel, username),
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
        try {
          const word = input[1];

          if (!word) {
            throw new Error("Provide a amount of times to spam!");
          }

          const spamCount = Number.parseInt(word);

          for (let i = 0; i < spamCount; i++) {
            const logMessage = getMaliciousLog();
            await publishGameLog(channel, username, logMessage);
          }
        } catch (e) {
          if (e instanceof Error) {
            console.log(e.message);
          }
        }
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

export async function publishGameLog(
  ch: amqp.ConfirmChannel,
  username: string,
  message: string,
) {
  const gameLog: GameLog = {
    timestamp: Date.now(),
    username,
    message,
  };

  await publishMsgPack(
    ch,
    ExchangePerilTopic,
    `${GameLogSlug}.${username}`,
    gameLog,
  );
}
