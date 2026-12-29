import { CareerGoalKind } from "#shared/career/CareerGoalKind";
import type { CareerGoal } from "#shared/career/CareerRegion";
import { getCardDefinition } from "#shared/cards/registry";
import { CardKind } from "#shared/schema/enums";

type Params = {
  goal: CareerGoal;
  mainDeck: readonly string[];
  turnCount: number;
  securityCount: number;
};

function hasKind(cardIds: readonly string[], kind: CardKind): boolean {
  return cardIds.some((cardId) => getCardDefinition(cardId)?.kinds.includes(kind));
}

export function isCareerGoalMet({ goal, mainDeck, turnCount, securityCount }: Params): boolean {
  switch (goal.kind) {
    case CareerGoalKind.WIN_BY_TURN.value:
      return turnCount <= (goal.amount ?? 0);
    case CareerGoalKind.KEEP_SECURITY.value:
      return securityCount >= (goal.amount ?? 0);
    case CareerGoalKind.NO_OPTIONS.value:
      return !hasKind(mainDeck, CardKind.Option);
    case CareerGoalKind.NO_TAMERS.value:
      return !hasKind(mainDeck, CardKind.Tamer);
  }
}
