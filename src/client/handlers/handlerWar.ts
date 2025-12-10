import amqp from "amqplib";

import { type RecognitionOfWar } from "../../internal/gamelogic/gamedata.js";
import { type GameState } from "../../internal/gamelogic/gamestate.js";
import { handleWar, WarOutcome } from "../../internal/gamelogic/war.js";
import { type AckType } from "../../internal/pubsub/types.js";
import { publishGameLog } from "../index.js";

export function handlerWar(
  gs: GameState,
  ch: amqp.ConfirmChannel,
  username: string,
): (rw: RecognitionOfWar) => Promise<AckType> {
  return async (rw) => {
    const outcome = handleWar(gs, rw);

    switch (outcome.result) {
      case WarOutcome.NotInvolved: {
        return "NackRequeue";
      }
      case WarOutcome.NoUnits: {
        return "NackDiscard";
      }
      case WarOutcome.OpponentWon: {
        const { winner, loser } = outcome;
        const message = `${winner} won a war against ${loser}`;

        try {
          await publishGameLog(ch, username, message);
          return "Ack";
        } catch {
          return "NackRequeue";
        }
      }
      case WarOutcome.YouWon: {
        const { winner, loser } = outcome;
        const message = `${winner} won a war against ${loser}`;

        try {
          await publishGameLog(ch, username, message);
          return "Ack";
        } catch {
          return "NackRequeue";
        }
      }
      case WarOutcome.Draw: {
        const { attacker, defender } = outcome;
        const message = `A war between ${attacker} and ${defender} resulted in a draw`;

        try {
          await publishGameLog(ch, username, message);
          return "Ack";
        } catch {
          return "NackRequeue";
        }
      }
      default: {
        console.log("Invalid outcome");
        return "NackDiscard";
      }
    }
  };
}
