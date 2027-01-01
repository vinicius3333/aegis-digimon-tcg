import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { isCareerGoalMet } from "@aegis/shared/career/isCareerGoalMet";
import type { GameState } from "@aegis/shared/schema/GameState";
import type { CareerGoalReadout } from "@/game/career/CareerGoalReadout";

type Params = {
  foeId: string | undefined;
  mainDeck: readonly string[] | undefined;
  state: Pick<GameState, "gameOver" | "winnerSeat" | "turnCount" | "players">;
  viewerSeat: number;
};

export function getCareerGoalReadout({ foeId, mainDeck, state, viewerSeat }: Params): CareerGoalReadout | undefined {
  const goal = findCareerFoe(foeId)?.foe.goal;
  const viewer = state.players[viewerSeat];
  if (!goal || !mainDeck || !viewer) {
    return undefined;
  }
  if (!state.gameOver) {
    return { goal, mainDeck };
  }
  const { turnCount } = state;
  const isMet =
    state.winnerSeat === viewerSeat &&
    isCareerGoalMet({ goal, mainDeck, turnCount, securityCount: viewer.securityCount });
  return { goal, mainDeck, isMet };
}
