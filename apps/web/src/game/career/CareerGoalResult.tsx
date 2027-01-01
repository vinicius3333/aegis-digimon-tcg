import type { CareerGoal } from "@aegis/shared/career/CareerRegion";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { useTranslation } from "@/i18n/useTranslation";
import "@/game/career/careerGoal.css";

type Props = { goal: CareerGoal; isMet: boolean };

export function CareerGoalResult({ goal, isMet }: Props) {
  const { t } = useTranslation();
  return (
    <p className="career-goal-result" data-met={isMet || undefined}>
      <span className="career-goal-result__star">
        <CareerBonusStar isDone={isMet} size={isMet ? 40 : 26} />
      </span>
      <span>
        <strong>{t(isMet ? "careerBattle.goal.met" : "careerBattle.goal.missed")}</strong>
        <small>{getCareerGoalText({ goal, t })}</small>
      </span>
    </p>
  );
}
