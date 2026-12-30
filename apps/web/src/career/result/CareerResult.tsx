import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { CityLotId } from "@/career/city/places/CityLotId";
import { getFoeLotId } from "@/career/city/places/getFoeLotId";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { CareerCardPicker } from "@/career/result/CareerCardPicker";
import { CareerMatchResult } from "@/career/result/CareerMatchResult";
import { CareerNewsTiles } from "@/career/result/CareerNewsTiles";
import { CareerRewardTiles } from "@/career/result/CareerRewardTiles";
import { listCareerNews } from "@/career/result/listCareerNews";
import { CareerRivalStage } from "@/career/rivalStage/CareerRivalStage";
import { useStandeeRoom } from "@/career/rivalStage/useStandeeRoom";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerNotice } from "@/career/shell/CareerNotice";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { getResidentMilestoneKey } from "@/career/talk/getResidentMilestoneKey";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/result/result.css";

const RETRY_DELAY_MS = 1200;
const RETRY_LIMIT = 8;
const BANNER_ROOM = 72;

type Props = {
  matchId: string;
  profile: CareerProfile;
  busy: boolean;
  onReload: () => Promise<unknown>;
  onNavigate: (route: CareerRoute) => void;
  onChooseCard: (cardId: string) => void;
};

export function CareerResult({ matchId, profile, busy, onReload, onNavigate, onChooseCard }: Props) {
  const { t } = useTranslation();
  const [attempts, setAttempts] = useState(0);
  const reward = profile.lastReward?.matchId === matchId ? profile.lastReward : undefined;
  const match = profile.lastMatch?.matchId === matchId ? profile.lastMatch : undefined;
  const isWaiting = !reward && !match && attempts < RETRY_LIMIT;

  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    const timer = setTimeout(() => {
      void onReload().then(() => setAttempts((count) => count + 1));
    }, RETRY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isWaiting, attempts, onReload]);

  if (reward) {
    return (
      <RewardDetails
        reward={reward}
        profile={profile}
        busy={busy}
        onNavigate={onNavigate}
        onChooseCard={onChooseCard}
      />
    );
  }
  if (match) {
    return <CareerMatchResult match={match} onNavigate={onNavigate} />;
  }
  return (
    <CareerNotice still="stage-middle">
      <p>{isWaiting ? t("career.result.saving") : t("career.result.missing")}</p>
      {isWaiting ? null : (
        <CareerButton isMain onClick={() => setAttempts(0)}>
          {t("career.retry")}
        </CareerButton>
      )}
    </CareerNotice>
  );
}

type DetailsProps = Omit<Props, "matchId" | "onReload"> & { reward: CareerBattleReward };

function RewardDetails({ reward, profile, busy, onNavigate, onChooseCard }: DetailsProps) {
  const { t, locale } = useTranslation();
  const [isShowingNews, setIsShowingNews] = useState(false);
  const [isShowingDetails, setIsShowingDetails] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const { height: cardHeight } = useTrailStageSize(card);
  const hasStandeeRoom = useStandeeRoom({ stage, headroom: BANNER_ROOM });
  const detailsId = useId();
  const titleId = useId();

  useEffect(() => {
    if (isShowingNews) {
      panel.current?.focus({ preventScroll: true });
    }
  }, [isShowingNews]);

  const found = findCareerFoe(reward.foeId);
  if (!found) {
    return null;
  }
  const { foe, region } = found;
  const { won, firstWin, goalMet, bits, missionBits = 0, data = 0 } = reward;
  const allPacks = Object.values(reward.packs).reduce((sum, count) => sum + count, 0);
  const goalPacks = goalMet ? Math.min(careerEconomy.goalPacks, allPacks) : 0;
  const choice = profile.choice?.foeId === foe.id ? profile.choice : null;
  const lotId = getFoeLotId({ foeId: foe.id });
  const completedJourney = firstWin && getCareerJourneyProgress(profile).isComplete;
  const news = firstWin ? listCareerNews({ foe, region, locale, t, completedJourney }) : [];
  if (completedJourney) {
    news.push({ icon: "trophy", label: t("career.tab.league") });
  }
  const residents = profile.victories.filter((foeId) => getFoeLotId({ foeId })).length + 1;
  const hasMovedIn = firstWin && lotId !== undefined;
  const milestoneKey = hasMovedIn ? getResidentMilestoneKey({ residents }) : undefined;
  const moment = won ? RivalMoment.WIN.value : RivalMoment.LOSS.value;
  const deckId = careerDeckPreference.read(CareerScope.JOURNEY.value);
  const ownDeckId = profile.collection.decks.find(({ id }) => id === deckId)?.id;
  const next: CareerRoute =
    won && !firstWin ? { section: CareerSection.JOURNEY.value, id: region.id } : { section: CareerSection.CITY.value };
  const hasNews = firstWin || choice !== null;

  const commands = (
    <div className="career-result__commands" onKeyDown={moveMenuFocus}>
      {won ? null : (
        <>
          <CareerButton isMain onClick={() => onNavigate({ section: CareerSection.FIGHT.value, id: foe.id })}>
            {t("career.fight.rematch")}
          </CareerButton>
          <CareerButton onClick={() => onNavigate({ section: CareerSection.DECKS.value, id: ownDeckId })}>
            {t("career.deck.edit")}
          </CareerButton>
        </>
      )}
      {allPacks > 0 ? (
        <CareerButton
          isMain={!choice}
          icon="booster"
          packIds={Object.keys(reward.packs)}
          onClick={() => onNavigate({ section: CareerSection.BOOSTERS.value })}
        >
          {t("career.result.packs")}
        </CareerButton>
      ) : null}
      <CareerButton onClick={() => onNavigate(next)}>{t("career.result.continue")}</CareerButton>
    </div>
  );

  if (isShowingNews) {
    return (
      <CareerScene
        key="news"
        className="career-result"
        image={
          lotId
            ? getCityStillPath({ name: lotId === CityLotId.ARENA.value ? "result" : lotId })
            : getCareerRegionScene({ region })
        }
      >
        <h2 id={titleId} className="career-banner" data-won data-long>
          <span>{news.length > 0 ? t("career.result.unlocked") : t("career.choice.title")}</span>
        </h2>
        <section ref={panel} className="career-window career-result__card" aria-labelledby={titleId} tabIndex={-1}>
          {hasMovedIn ? (
            <p className="career-result__line">
              <CareerCharm name={foe.name} />
              <strong>{t("career.result.arrived", { name: foe.name })}</strong>
            </p>
          ) : null}
          {news.length > 0 ? <CareerNewsTiles news={news} /> : null}
          {completedJourney ? (
            <p className="career-rewards__mark">
              {t("career.result.completedJourney", {
                bits: careerEconomy.completedJourneyBits.toLocaleString(locale),
                data: careerEconomy.completedJourneyData.toLocaleString(locale),
              })}
            </p>
          ) : null}
          {firstWin && foe.boss && !completedJourney ? (
            <p className="career-rewards__mark">
              {t("career.result.bossBonus", { bits: careerEconomy.bitsPerBoss, data: careerEconomy.dataPerBoss })}
            </p>
          ) : null}
          {milestoneKey ? (
            <p className="career-result__line">
              <CareerCharm name={careerShopkeeper.name} />
              {t(milestoneKey)}
            </p>
          ) : null}
          {choice ? <CareerCardPicker choice={choice} busy={busy} onChoose={onChooseCard} /> : null}
          {commands}
        </section>
      </CareerScene>
    );
  }

  return (
    <CareerScene
      key="fight"
      className="career-result"
      image={getCareerRegionScene({ region })}
      style={{ "--card-height": `${cardHeight}px` } as CSSProperties}
    >
      <CareerRivalStage ref={stage} regionId={region.id} name={foe.name} hasRoom={hasStandeeRoom} />
      <h2 id={titleId} className="career-banner" data-won={won || undefined}>
        <span>{won ? t("career.result.youWon") : t("career.result.youLost")}</span>
      </h2>
      <section ref={card} className="career-window career-result__card" aria-labelledby={titleId}>
        <header className="career-result__line">
          <p>{t(getRivalLineKey({ foeId: foe.id, moment }))}</p>
          <button
            type="button"
            className="career-chip-button"
            aria-expanded={isShowingDetails}
            aria-controls={detailsId}
            onClick={() => {
              playSound("nav");
              setIsShowingDetails(!isShowingDetails);
            }}
          >
            {t("sealed.product.availability")}
          </button>
        </header>
        <ul id={detailsId} className="career-result__details" hidden={!isShowingDetails}>
          <li>
            <CareerBonusStar isDone={goalMet} />
            {getCareerGoalText({ goal: foe.goal, t })}
          </li>
          {missionBits > 0 ? (
            <>
              <li>
                <HudIcon name="bits" size={24} />
                {firstWin ? t("career.fight.firstWin") : t("career.fight.rematch")}
                <strong>{t("career.loot.bits", { count: (bits - missionBits).toLocaleString(locale) })}</strong>
              </li>
              <li>
                <HudIcon name="missions" size={24} />
                {t("career.mission.title")}
                <strong>{t("career.mission.paid", { bits: missionBits.toLocaleString(locale) })}</strong>
              </li>
            </>
          ) : null}
          {allPacks === 0 && bits === 0 ? (
            <li>
              <HudIcon name="info" size={24} />
              {t("career.result.lostEarly", { bits: careerEconomy.lossBits, turn: careerEconomy.lossMinimumTurns })}
            </li>
          ) : null}
        </ul>
        {bits > 0 || data > 0 || allPacks > 0 ? (
          <CareerRewardTiles bits={bits} data={data} packs={reward.packs} goalPacks={goalPacks} />
        ) : null}
        {hasNews ? (
          <CareerButton isMain onClick={() => setIsShowingNews(true)}>
            {t("career.result.continue")}
          </CareerButton>
        ) : (
          commands
        )}
      </section>
    </CareerScene>
  );
}
