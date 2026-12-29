import { CareerGoalKind } from "@aegis/shared/career/CareerGoalKind";
import type { CareerGoal } from "@aegis/shared/career/CareerRegion";
import type { Translate } from "@/i18n/translationTypes";

type Params = { goal: CareerGoal; t: Translate };

export function getCareerGoalText({ goal, t }: Params): string {
  const amount = goal.amount ?? 0;
  switch (goal.kind) {
    case CareerGoalKind.WIN_BY_TURN.value:
      return t("career.goal.turn", { turn: amount });
    case CareerGoalKind.KEEP_SECURITY.value:
      return t("career.goal.security", { count: amount });
    case CareerGoalKind.NO_OPTIONS.value:
      return t("career.goal.noOptions");
    case CareerGoalKind.NO_TAMERS.value:
      return t("career.goal.noTamers");
  }
}
