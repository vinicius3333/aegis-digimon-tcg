import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerMission } from "@aegis/shared/career/CareerMission";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { hasCareerChallengeReward } from "@/career/challenges/hasCareerChallengeReward";
import { CareerMissionTrack } from "@/career/shell/CareerMissionTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/challenges/challenges.css";

const missions = Object.values(CareerMission);

type Props = { profile: CareerProfile; onClick: () => void };

export function CareerMissionStrip({ profile, onClick }: Props) {
  const { t } = useTranslation();
  const hasMissions = isCareerServiceOpen({ service: CareerService.MISSIONS.value, victories: profile.victories });
  const title = hasMissions ? t("career.service.missions") : t("careerPlayers.challenges.title");
  const done = missions.filter(({ value, target }) =>
    profile.missions.some((entry) => entry.mission === value && entry.progress >= target),
  ).length;
  const status = t("career.mission.progress", { progress: done, target: missions.length });
  const label = hasMissions ? `${title}: ${status}` : title;
  const isReady = profile.challenges.some(hasCareerChallengeReward);
  return (
    <button
      type="button"
      className="career-window career-mission-strip"
      data-ready={isReady || undefined}
      aria-haspopup="dialog"
      aria-label={isReady ? `${label}. ${t("careerPlayers.challenges.ready")}` : label}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <HudIcon name="missions" />
      <span className="career-mission-strip__title">{title}</span>
      {hasMissions ? <CareerMissionTrack done={done} total={missions.length} /> : null}
    </button>
  );
}
