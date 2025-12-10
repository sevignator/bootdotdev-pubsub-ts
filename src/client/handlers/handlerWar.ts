import { type RecognitionOfWar } from "../../internal/gamelogic/gamedata.js";
import { type GameState } from "../../internal/gamelogic/gamestate.js";
import { handleWar, WarOutcome } from "../../internal/gamelogic/war.js";
import { type AckType } from "../../internal/pubsub/pubsub.js";

export function handlerWar(
  gs: GameState,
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
        return "Ack";
      }
      case WarOutcome.YouWon: {
        return "Ack";
      }
      case WarOutcome.Draw: {
        return "Ack";
      }
      default: {
        console.log("Invalid outcome");
        return "NackDiscard";
      }
    }
  };
}
