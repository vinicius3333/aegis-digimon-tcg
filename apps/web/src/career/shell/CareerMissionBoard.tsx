import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerMission } from "@aegis/shared/career/CareerMission";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { careerMissionKeys } from "@/career/careerMissionKeys";
import { CareerProgressBar } from "@/career/CareerProgressBar";
import { CareerChallengeRow } from "@/career/challenges/CareerChallengeRow";
import { getCareerLockText } from "@/career/home/getCareerLockText";
import { CareerDialog } from "@/career/shell/CareerDialog";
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
  const { missions, challenges, victories } = profile;
  const hasMissions = isCareerServiceOpen({ service: CareerService.MISSIONS.value, victories });
  const resetTime = new Date(Date.UTC(2026, 0, 1)).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const entries = Object.values(CareerMission).map((mission) => {
    const saved = missions.find((candidate) => candidate.mission === mission.value)?.progress ?? 0;
    return { mission, progress: Math.min(saved, mission.target), isDone: saved >= mission.target };
  });
  const done = entries.filter(({ isDone }) => isDone).length;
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
            {getCareerLockText({ service: CareerService.MISSIONS, title: t("career.service.missions"), t })}
          </p>
        </div>
      </CareerDialog>
    );
  }
  return (
    <CareerDialog
      className="career-missions"
      title={t("career.mission.title")}
      badge={<CareerMissionTrack done={done} total={entries.length} />}
      onClose={onClose}
    >
      <div className="career-dialog__scroll">
        <ul aria-label={t("career.mission.title")}>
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
        <p className="career-missions__note">{t("career.mission.reset", { time: resetTime })}</p>
        <h3>{t("careerPlayers.challenges.title")}</h3>
        {challengeList}
      </div>
    </CareerDialog>
  );
}
