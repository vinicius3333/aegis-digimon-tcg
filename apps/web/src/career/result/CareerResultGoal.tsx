import type { CareerGoal } from "@aegis/shared/career/CareerRegion";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { getStageDelay } from "@/career/result/getStageDelay";
import { resultTimeline } from "@/career/result/resultTimeline";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { goal: CareerGoal; isMet: boolean; isDone: boolean; hasPack: boolean };

export function CareerResultGoal({ goal, isMet, isDone, hasPack }: Props) {
  const { t } = useTranslation();
  return (
    <p
      className="career-result__goal"
      data-met={isMet || undefined}
      data-done={isDone || undefined}
      style={getStageDelay(resultTimeline.goal)}
    >
      <CareerBonusStar isDone={isDone} size={36} />
      <span>
        <strong>{getCareerGoalText({ goal, t })}</strong>
        {hasPack ? <small>{t("career.loot.goal")}</small> : null}
      </span>
    </p>
  );
}
