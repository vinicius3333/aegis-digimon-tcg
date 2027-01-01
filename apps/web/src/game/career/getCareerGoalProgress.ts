import { CareerGoalKind } from "@aegis/shared/career/CareerGoalKind";
import type { CareerGoal } from "@aegis/shared/career/CareerRegion";
import type { Translate } from "@/i18n/translationTypes";

type Params = { goal: CareerGoal; turnCount: number; securityCount: number; isLost: boolean; t: Translate };

type Progress = { short?: string; text: string; lostHint: string };

export function getCareerGoalProgress({ goal, turnCount, securityCount, isLost, t }: Params): Progress {
  const limit = goal.amount ?? 0;
  switch (goal.kind) {
    case CareerGoalKind.WIN_BY_TURN.value:
      return {
        short: `${turnCount}/${limit}`,
        text: t("careerBattle.goal.turn", { turn: turnCount, limit }),
        lostHint: t("careerBattle.goal.turnLost", { limit }),
      };
    case CareerGoalKind.KEEP_SECURITY.value:
      return {
        short: `${securityCount}/${limit}+`,
        text: t("careerBattle.goal.security", { count: securityCount, limit }),
        lostHint: t("careerBattle.goal.securityLost"),
      };
    case CareerGoalKind.NO_OPTIONS.value:
      return {
        text: t(isLost ? "careerBattle.goal.hasOptions" : "careerBattle.goal.noOptions"),
        lostHint: t("careerBattle.goal.deckLost"),
      };
    case CareerGoalKind.NO_TAMERS.value:
      return {
        text: t(isLost ? "careerBattle.goal.hasTamers" : "careerBattle.goal.noTamers"),
        lostHint: t("careerBattle.goal.deckLost"),
      };
  }
}
