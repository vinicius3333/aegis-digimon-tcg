import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { hasCareerChallengeReward } from "@/career/challenges/hasCareerChallengeReward";
import { CareerMissionTrack } from "@/career/shell/CareerMissionTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/challenges/challenges.css";

type Props = { profile: CareerProfile; onClick: () => void };

export function CareerMissionStrip({ profile, onClick }: Props) {
  const { t } = useTranslation();
  const hasMissions = isCareerServiceOpen({
    service: CareerService.MISSIONS.value,
    victories: listCareerUnlocks(profile),
  });
  const title = hasMissions ? t("career.service.missions") : t("careerPlayers.challenges.title");
  const done = profile.missions.filter(({ paid }) => paid).length;
  const total = profile.missions.length;
  const status = t("career.mission.progress", { progress: done, target: total });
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
      {hasMissions ? <CareerMissionTrack done={done} total={total} /> : null}
    </button>
  );
}
