import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useId, useRef, type CSSProperties } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { CareerResultCommands } from "@/career/result/CareerResultCommands";
import { CareerResultDetails } from "@/career/result/CareerResultDetails";
import { CareerResultGoal } from "@/career/result/CareerResultGoal";
import { CareerResultMissions } from "@/career/result/CareerResultMissions";
import { CareerResultTip } from "@/career/result/CareerResultTip";
import { CareerRewardTiles } from "@/career/result/CareerRewardTiles";
import { getCareerPacksText } from "@/career/result/getCareerPacksText";
import { listResultCues } from "@/career/result/listResultCues";
import { useStagedResult } from "@/career/result/useStagedResult";
import { CareerRivalStage } from "@/career/rivalStage/CareerRivalStage";
import { useStandeeRoom } from "@/career/rivalStage/useStandeeRoom";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { useTranslation } from "@/i18n/useTranslation";

const BANNER_ROOM = 72;

type Props = {
  reward: CareerBattleReward;
  foe: CareerFoe;
  region: CareerRegion;
  profile: CareerProfile;
  hasNews: boolean;
  onShowNews: () => void;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerRivalResult({ reward, foe, region, profile, hasNews, onShowNews, onNavigate }: Props) {
  const { t, locale } = useTranslation();
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const { height: cardHeight } = useTrailStageSize(card);
  const hasStandeeRoom = useStandeeRoom({ stage, headroom: BANNER_ROOM });
  const titleId = useId();
  const { won, firstWin, goalMet, bits, missionBits = 0, data = 0, packs, dailyPacks = 0 } = reward;
  const packCount = Object.values(packs).reduce((sum, count) => sum + count, 0);
  const goalPacks = goalMet ? Math.min(careerEconomy.goalPacks, packCount - dailyPacks) : 0;
  const hasPrize = bits > 0 || data > 0 || packCount > 0;
  const hasBreakdown = missionBits > 0 || dailyPacks > 0;
  const winLabel = firstWin ? t("career.fight.firstWin") : t("career.fight.rematch");
  const moment = won ? RivalMoment.WIN.value : RivalMoment.LOSS.value;
  const hasMissions =
    profile.missions.length > 0 &&
    isCareerServiceOpen({ service: CareerService.MISSIONS.value, victories: listCareerUnlocks(profile) });
  const isSettled = useStagedResult({
    cues: listResultCues({
      won,
      bits,
      data,
      packKinds: Object.keys(packs).length,
      goalMet,
      hasMissionPrize: missionBits > 0,
    }),
  });

  return (
    <CareerScene
      className={isSettled ? "career-result career-result--settled" : "career-result"}
      image={getCareerRegionScene({ region })}
      style={{ "--card-height": `${cardHeight}px` } as CSSProperties}
    >
      <CareerRivalStage ref={stage} regionId={region.id} name={foe.name} hasRoom={hasStandeeRoom} isBeaten={won} />
      <h2 id={titleId} className="career-banner" data-won={won || undefined}>
        <span>{won ? t("career.result.youWon") : t("career.result.youLost")}</span>
      </h2>
      <section ref={card} className="career-window career-result__card" aria-labelledby={titleId}>
        <CareerResultDetails matchId={reward.matchId} line={t(getRivalLineKey({ foeId: foe.id, moment }))}>
          {hasBreakdown ? (
            <>
              <li>
                <HudIcon name="bits" size={24} />
                {won ? winLabel : t("career.result.youLost")}
                <strong>{t("career.loot.bits", { count: (bits - missionBits).toLocaleString(locale) })}</strong>
              </li>
              {missionBits > 0 ? (
                <li>
                  <HudIcon name="missions" size={24} />
                  {t("career.mission.title")}
                  <strong>{t("career.mission.paid", { bits: missionBits.toLocaleString(locale) })}</strong>
                </li>
              ) : null}
              {dailyPacks > 0 ? (
                <li>
                  <HudIcon name="booster" size={24} />
                  {t("career.daily.title")}
                  <strong>{getCareerPacksText({ count: dailyPacks, t })}</strong>
                </li>
              ) : null}
            </>
          ) : null}
        </CareerResultDetails>
        {hasPrize ? <CareerRewardTiles bits={bits} data={data} packs={packs} isSettled={isSettled} /> : null}
        {hasPrize || won ? null : (
          <p className="career-result__unpaid">
            {t("career.result.lostEarly", { bits: careerEconomy.lossBits, turn: careerEconomy.lossMinimumTurns })}
          </p>
        )}
        {won ? (
          <CareerResultGoal
            goal={foe.goal}
            isMet={goalMet}
            isDone={goalMet || profile.goals.includes(foe.id)}
            hasPack={goalPacks > 0}
          />
        ) : null}
        {hasMissions ? <CareerResultMissions missions={profile.missions} bits={missionBits} /> : null}
        {won ? null : <CareerResultTip foe={foe} region={region} profile={profile} onNavigate={onNavigate} />}
        {hasNews ? (
          <CareerButton isMain onClick={onShowNews}>
            {t("career.result.continue")}
          </CareerButton>
        ) : (
          <CareerResultCommands reward={reward} profile={profile} onNavigate={onNavigate} />
        )}
      </section>
    </CareerScene>
  );
}
