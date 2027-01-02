import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import type { RoguelikeLastMatch, RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { RoguelikeRunStatus } from "@aegis/shared/roguelike/RoguelikeRunStatus";
import { useId } from "react";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerNewsTiles } from "@/career/result/CareerNewsTiles";
import { CareerResultDetails } from "@/career/result/CareerResultDetails";
import { CareerRewardTiles } from "@/career/result/CareerRewardTiles";
import { listCareerOpenings } from "@/career/result/listCareerOpenings";
import { listResultCues } from "@/career/result/listResultCues";
import { useStagedResult } from "@/career/result/useStagedResult";
import { RoguelikeTrack } from "@/career/roguelike/RoguelikeTrack";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { usePerkWords } from "@/game/perks/usePerkWords";
import type { Translate } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  run: RoguelikeRun;
  match: RoguelikeLastMatch;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  onContinue: () => void;
};

export function RoguelikeMatchResult({ run, match, profile, onContinue }: Props) {
  const { t, locale } = useTranslation();
  const getPerkWords = usePerkWords();
  const titleId = useId();
  const { won, bits, stake, lostPerk } = match;
  const hasCounted = stake !== MatchStake.NONE.value;
  const isFinished = run.status === RoguelikeRunStatus.FINISHED.value;
  const change = won ? "gained" : "lost";
  const openings =
    won && hasCounted
      ? listCareerOpenings({
          before: listCareerUnlocks({ ...profile, arenaWins: profile.arenaWins - 1 }),
          after: listCareerUnlocks(profile),
          locale,
          t,
        })
      : [];
  const isSettled = useStagedResult({
    cues: listResultCues({ won, bits, data: 0, packKinds: 0, goalMet: false, hasMissionPrize: false }),
  });
  return (
    <CareerScene
      className={isSettled ? "career-result career-result--settled" : "career-result"}
      image={getCityStillPath({ name: "result" })}
    >
      <h2 id={titleId} className="career-banner" data-won={won || undefined}>
        <span>{t(won ? "career.result.youWon" : "career.result.youLost")}</span>
      </h2>
      <section className="career-window career-result__card arena-result" aria-labelledby={titleId}>
        <RoguelikeTrack run={run} change={hasCounted ? change : undefined} />
        <p className="arena-result__line">{getProgressText({ run, match, isFinished, t })}</p>
        <CareerResultDetails matchId={match.matchId} />
        {bits > 0 ? <CareerRewardTiles bits={bits} data={0} packs={{}} isSettled={isSettled} /> : null}
        {openings.length > 0 ? (
          <div className="arena-unlock">
            <p>{t("career.result.unlocked")}</p>
            <CareerNewsTiles news={openings} />
          </div>
        ) : null}
        {bits === 0 && hasCounted ? (
          <p className="career-result__unpaid">
            {t("roguelike.result.early", { turn: careerEconomy.lossMinimumTurns })}
          </p>
        ) : null}
        {lostPerk && !isFinished ? (
          <p className="arena-result__perk">
            <HudIcon name={`perk-${lostPerk}`} size={40} />
            {t("roguelike.result.lostPerk", { perk: getPerkWords(lostPerk).name })}
          </p>
        ) : null}
        <div className="career-result__commands">
          <CareerButton isMain onClick={onContinue}>
            {getContinueText({ hasCounted, isFinished, t })}
          </CareerButton>
        </div>
      </section>
    </CareerScene>
  );
}

type ProgressParams = Pick<Props, "run" | "match"> & { isFinished: boolean; t: Translate };

function getProgressText({ run: { hearts }, match: { won, stake }, isFinished, t }: ProgressParams): string {
  if (stake === MatchStake.NONE.value) {
    return t("roguelike.result.fun");
  }
  if (won) {
    return isFinished ? t("roguelike.result.complete") : t("roguelike.result.win");
  }
  if (isFinished) {
    return t("roguelike.result.over");
  }
  return hearts === 1 ? t("roguelike.result.lastLife") : t("roguelike.result.loss", { lives: hearts });
}

type ContinueParams = { hasCounted: boolean; isFinished: boolean; t: Translate };

function getContinueText({ hasCounted, isFinished, t }: ContinueParams): string {
  if (isFinished) {
    return t("roguelike.result.prize");
  }
  return hasCounted ? t("roguelike.result.next") : t("roguelike.toArena");
}
