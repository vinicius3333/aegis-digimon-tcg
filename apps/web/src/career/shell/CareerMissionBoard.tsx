import type { CareerMissionProgress } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerMission } from "@aegis/shared/career/CareerMission";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { careerMissionKeys } from "@/career/careerMissionKeys";
import { CareerProgressBar } from "@/career/CareerProgressBar";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerMissionTrack } from "@/career/shell/CareerMissionTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { missions: readonly CareerMissionProgress[]; onClose: () => void };

export function CareerMissionBoard({ missions, onClose }: Props) {
  const { t, locale } = useTranslation();
  const resetTime = new Date(Date.UTC(2026, 0, 1)).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const entries = Object.values(CareerMission).map((mission) => {
    const saved = missions.find((candidate) => candidate.mission === mission.value)?.progress ?? 0;
    return { mission, progress: Math.min(saved, mission.target), isDone: saved >= mission.target };
  });
  const done = entries.filter(({ isDone }) => isDone).length;
  return (
    <CareerDialog
      className="career-missions"
      title={t("career.mission.title")}
      badge={<CareerMissionTrack done={done} total={entries.length} />}
      onClose={onClose}
    >
      <ul>
        {entries.map(({ mission, progress, isDone }) => {
          const progressText = t("career.mission.progress", { progress, target: mission.target });
          const prizeText = t("career.mission.paid", { bits: careerEconomy.missionBits });
          return (
            <li key={mission.value} data-done={isDone || undefined}>
              <CareerBonusStar isDone={isDone} size={28} />
              <div>
                <span>{t(careerMissionKeys[mission.value])}</span>
                <span>
                  <CareerProgressBar value={progress} maximum={mission.target} label={progressText} />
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
                    <span aria-hidden="true">+{careerEconomy.missionBits}</span>
                    <span className="aegis-sr-only">{prizeText}</span>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p>{t("career.mission.reset", { time: resetTime })}</p>
    </CareerDialog>
  );
}
