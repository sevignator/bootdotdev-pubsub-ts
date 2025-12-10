import { type ConfirmChannel } from "amqplib";
import {
  type ArmyMove,
  type RecognitionOfWar,
} from "../../internal/gamelogic/gamedata.js";
import { type GameState } from "../../internal/gamelogic/gamestate.js";
import { handleMove, MoveOutcome } from "../../internal/gamelogic/move.js";
import { publishJSON } from "../../internal/pubsub/publish.js";
import { type AckType } from "../../internal/pubsub/types.js";
import {
  ExchangePerilTopic,
  WarRecognitionsPrefix,
} from "../../internal/routing/routing.js";

export function handlerMove(
  gs: GameState,
  channel: ConfirmChannel,
  username: string,
): (move: ArmyMove) => Promise<AckType> {
  return async (move) => {
    const moveOutcome = handleMove(gs, move);
    process.stdout.write("> ");

    switch (moveOutcome) {
      case MoveOutcome.Safe:
        return "Ack";
      case MoveOutcome.MakeWar:
        const recognition: RecognitionOfWar = {
          attacker: move.player,
          defender: gs.getPlayerSnap(),
        };

        try {
          await publishJSON(
            channel,
            ExchangePerilTopic,
            `${WarRecognitionsPrefix}.${username}`,
            recognition,
          );
          return "Ack";
        } catch {
          return "NackDiscard";
        }
      case MoveOutcome.SamePlayer:
        return "NackDiscard";
      default:
        return "NackDiscard";
    }
  };
}
