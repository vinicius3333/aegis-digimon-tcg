import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { CareerChallengeRow } from "@/career/challenges/CareerChallengeRow";
import { getCareerLockText } from "@/career/home/getCareerLockText";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerMissionRow } from "@/career/shell/CareerMissionRow";
import { CareerMissionTrack } from "@/career/shell/CareerMissionTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/challenges/challenges.css";

type Props = {
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: ShowCareerNotice;
  onClose: () => void;
};

export function CareerMissionBoard({ profile, busy, run, onNotice, onClose }: Props) {
  const { t, locale } = useTranslation();
  const { missions, challenges } = profile;
  const hasMissions = isCareerServiceOpen({
    service: CareerService.MISSIONS.value,
    victories: listCareerUnlocks(profile),
  });
  const resetTime = new Date(Date.UTC(2026, 0, 1)).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const done = missions.filter(({ paid }) => paid).length;
  const challengeList = (
    <ul aria-label={t("careerPlayers.challenges.title")}>
      {Object.values(CareerChallenge).map(({ value: challenge }) => (
        <CareerChallengeRow
          key={challenge}
          progress={challenges.find((saved) => saved.challenge === challenge) ?? { challenge, amount: 0, claimed: 0 }}
          busy={busy}
          run={run}
          onNotice={onNotice}
        />
      ))}
    </ul>
  );
  if (!hasMissions) {
    return (
      <CareerDialog className="career-missions" title={t("careerPlayers.challenges.title")} onClose={onClose}>
        <div className="career-dialog__scroll">
          {challengeList}
          <p className="career-missions__note">
            <HudIcon name="lock" size={20} />
            {getCareerLockText({ service: CareerService.MISSIONS, title: t("career.service.missions"), profile, t })}
          </p>
        </div>
      </CareerDialog>
    );
  }
  return (
    <CareerDialog
      className="career-missions"
      title={t("career.mission.title")}
      badge={<CareerMissionTrack done={done} total={missions.length} />}
      onClose={onClose}
    >
      <div className="career-dialog__scroll">
        <ul aria-label={t("career.mission.title")}>
          {missions.map((entry) => (
            <CareerMissionRow key={entry.mission} entry={entry} />
          ))}
        </ul>
        <p className="career-missions__note">
          {t("career.mission.reset", { time: resetTime })} {t("career.mission.players")}
        </p>
        <h3>{t("careerPlayers.challenges.title")}</h3>
        {challengeList}
      </div>
    </CareerDialog>
  );
}
