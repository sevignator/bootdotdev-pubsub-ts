import {
  GameState,
  type PlayingState,
} from "../../internal/gamelogic/gamestate.js";
import { handlePause } from "../../internal/gamelogic/pause.js";
import { type AckType } from "../../internal/pubsub/pubsub.js";

export function handlerPause(
  gs: GameState,
): (playingState: PlayingState) => Promise<AckType> {
  return async (playingState) => {
    handlePause(gs, playingState);
    process.stdout.write("> ");
    return "Ack";
  };
}
