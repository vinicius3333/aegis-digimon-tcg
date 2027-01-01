import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { canBorrowCareerDeck } from "@aegis/shared/career/canBorrowCareerDeck";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import { getCareerPrize } from "@aegis/shared/career/getCareerPrize";
import { isCareerRegionComplete } from "@aegis/shared/career/isCareerRegionComplete";
import { useEffect, useId, useRef } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { CityLotId } from "@/career/city/places/CityLotId";
import { getFoeLotId } from "@/career/city/places/getFoeLotId";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { CareerDeckUnlock } from "@/career/result/CareerDeckUnlock";
import { CareerNewsTiles } from "@/career/result/CareerNewsTiles";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import { CareerPendingChoice } from "@/career/result/CareerPendingChoice";
import { CareerResultCommands } from "@/career/result/CareerResultCommands";
import { listCareerNews } from "@/career/result/listCareerNews";
import { CareerRivalStage } from "@/career/rivalStage/CareerRivalStage";
import { useStandeeRoom } from "@/career/rivalStage/useStandeeRoom";
import { CareerScene } from "@/career/shell/CareerScene";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { getResidentMilestoneKey } from "@/career/talk/getResidentMilestoneKey";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

const BANNER_ROOM = 72;

type Props = {
  reward: CareerBattleReward;
  foe: CareerFoe;
  region: CareerRegion;
  profile: CareerProfile;
  busy: boolean;
  onNavigate: (route: CareerRoute) => void;
  onChoosePacks: (choice: CareerPackChoice) => Promise<boolean>;
  onOpenPacks: (packs: readonly CareerPackOrder[]) => void;
};

export function CareerResultNews({
  reward,
  foe,
  region,
  profile,
  busy,
  onNavigate,
  onChoosePacks,
  onOpenPacks,
}: Props) {
  const { t, locale } = useTranslation();
  const panel = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hasStandeeRoom = useStandeeRoom({ stage, headroom: BANNER_ROOM });
  const titleId = useId();
  const { firstWin } = reward;
  const { victories } = profile;
  const lotId = firstWin ? getFoeLotId({ foeId: foe.id }) : undefined;
  const completedJourney = firstWin && getCareerJourneyProgress(profile).isComplete;
  const news = firstWin ? listCareerNews({ foe, region, locale, t, completedJourney }) : [];
  const residents = victories.filter((foeId) => getFoeLotId({ foeId })).length + 1;
  const milestoneKey = lotId ? getResidentMilestoneKey({ residents }) : undefined;
  const topPrize = getCareerPrize({ foe: careerAreas.at(-1)!.foes.at(-1)!, victories });
  const clearedRegion = firstWin && isCareerRegionComplete({ region, victories });
  const nextRegion = findNextCareerFoe({ victories })?.region ?? region;
  const canUseDeck = firstWin && canBorrowCareerDeck({ foe, region: nextRegion });
  const isPicking = profile.choice?.foeId === foe.id;
  const arrivalText = lotId ? t("career.result.arrived", { name: foe.name }) : undefined;
  const plainTitle = arrivalText ?? (firstWin ? t("career.result.unlocked") : t("career.choice.title"));
  const clearTitle = completedJourney ? t("career.home.done") : t("career.result.regionClear");
  const stillName = lotId === CityLotId.ARENA.value ? "result" : lotId;

  useEffect(() => {
    playSound(clearedRegion ? "win" : "reveal");
    panel.current?.focus({ preventScroll: true });
  }, [clearedRegion]);

  return (
    <CareerScene
      className="career-result career-result--news"
      image={stillName ? getCityStillPath({ name: stillName }) : getCareerRegionScene({ region })}
    >
      {firstWin ? (
        <CareerRivalStage ref={stage} regionId={lotId ? "city" : region.id} name={foe.name} hasRoom={hasStandeeRoom} />
      ) : null}
      <h2 id={titleId} className="career-banner" data-won data-long data-clear={clearedRegion || undefined}>
        <span>
          {clearedRegion ? clearTitle : plainTitle} {clearedRegion ? <small>{region.name}</small> : null}
        </span>
      </h2>
      <section ref={panel} className="career-window career-result__card" aria-labelledby={titleId} tabIndex={-1}>
        {clearedRegion && arrivalText ? (
          <p className="career-result__arrival">
            {hasStandeeRoom ? null : <CareerCharm name={foe.name} />}
            {arrivalText}
          </p>
        ) : null}
        {news.length > 0 ? <CareerNewsTiles news={news} /> : null}
        {completedJourney ? (
          <p className="career-rewards__mark">
            {t("career.result.completedJourney", {
              bits: topPrize.bits.toLocaleString(locale),
              data: topPrize.data.toLocaleString(locale),
            })}
          </p>
        ) : null}
        {firstWin && foe.boss && !completedJourney && !isPicking ? (
          <p className="career-rewards__mark">
            {t("career.result.bossBonus", { bits: careerEconomy.bitsPerBoss, data: careerEconomy.dataPerBoss })}
          </p>
        ) : null}
        {milestoneKey && !isPicking ? (
          <p className="career-result__line">
            <CareerCharm name={careerShopkeeper.name} />
            {t(milestoneKey)}
          </p>
        ) : null}
        {canUseDeck && !isPicking ? <CareerDeckUnlock foe={foe} /> : null}
        <CareerPendingChoice
          isReward
          foeId={isPicking ? foe.id : undefined}
          profile={profile}
          busy={busy}
          onChoosePacks={onChoosePacks}
          onOpenPacks={onOpenPacks}
        />
        <CareerResultCommands reward={reward} profile={profile} isPicking={isPicking} onNavigate={onNavigate} />
      </section>
    </CareerScene>
  );
}
