import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerMission } from "@aegis/shared/career/CareerMission";
import { CareerMissionTrack } from "@/career/shell/CareerMissionTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

const missions = Object.values(CareerMission);

type Props = { profile: CareerProfile; lockText?: string; onClick: () => void };

export function CareerMissionStrip({ profile, lockText, onClick }: Props) {
  const { t } = useTranslation();
  const title = t("career.service.missions");
  const done = missions.filter(({ value, target }) =>
    profile.missions.some((entry) => entry.mission === value && entry.progress >= target),
  ).length;
  const status = t("career.mission.progress", { progress: done, target: missions.length });
  return (
    <button
      type="button"
      className="career-window career-mission-strip"
      aria-haspopup={lockText ? undefined : "dialog"}
      aria-label={lockText ?? `${title}: ${status}`}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <HudIcon name="missions" />
      <span className="career-mission-strip__title">{title}</span>
      {lockText ? <HudIcon name="lock" size={20} /> : <CareerMissionTrack done={done} total={missions.length} />}
    </button>
  );
}
