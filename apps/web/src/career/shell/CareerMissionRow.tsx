import type { CareerMissionProgress } from "@aegis/shared/career/CareerContracts";
import { CareerMission } from "@aegis/shared/career/CareerMission";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { CareerProgressBar } from "@/career/CareerProgressBar";
import { getCareerMissionText } from "@/career/getCareerMissionText";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { entry: CareerMissionProgress };

export function CareerMissionRow({ entry: { mission, progress, paid: isDone } }: Props) {
  const { t } = useTranslation();
  const details = Object.values(CareerMission).find(({ value }) => value === mission);
  if (!details) {
    return null;
  }
  const { target, bits } = details;
  const progressText = t("career.mission.progress", { progress, target });
  const prizeText = t("career.mission.paid", { bits });
  return (
    <li data-done={isDone || undefined}>
      <CareerBonusStar isDone={isDone} size={28} />
      <div>
        <span>{getCareerMissionText({ mission, t })}</span>
        <span>
          <CareerProgressBar value={progress} maximum={target} label={progressText} />
          <small aria-hidden="true">{progressText}</small>
        </span>
      </div>
      <span className="career-missions__prize">
        <HudIcon name={isDone ? "check" : "bits"} size={20} />
        {isDone ? (
          <>
            <span className="aegis-sr-only">{prizeText}</span>
            {t("career.mission.done")}
          </>
        ) : (
          <>
            <span aria-hidden="true">+{bits}</span>
            <span className="aegis-sr-only">{prizeText}</span>
          </>
        )}
      </span>
    </li>
  );
}
