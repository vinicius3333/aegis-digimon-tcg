import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import type { CareerLeague, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { useCallback, useState } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerCityBackdrop } from "@/career/city/scene/CareerCityBackdrop";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { CareerFeaturedCard } from "@/career/home/CareerFeaturedCard";
import { getCareerRegionTilePath } from "@/career/getCareerRegionTilePath";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { CareerHomeLock } from "@/career/home/CareerHomeLock";
import { CareerHomeTile } from "@/career/home/CareerHomeTile";
import type { CareerLock } from "@/career/home/CareerLock";
import { CareerMissionStrip } from "@/career/home/CareerMissionStrip";
import { CareerModeTile } from "@/career/home/CareerModeTile";
import { getCareerLockText } from "@/career/home/getCareerLockText";
import { countLeagueBoosters } from "@/career/league/countLeagueBoosters";
import { CareerPendingChoice } from "@/career/result/CareerPendingChoice";
import type { CareerKeptService } from "@/career/shell/CareerKeptService";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/home/home.css";

type GuardParams = { service: CareerKeptService; title: string; open: () => void };

type Props = {
  profile: CareerProfile;
  league: CareerLeague;
  busy: boolean;
  onNavigate: (route: CareerRoute) => void;
  onOpenMissions: () => void;
  onChooseCard: (cardId: string) => void;
};

export function CareerHome({ profile, league, busy, onNavigate, onOpenMissions, onChooseCard }: Props) {
  const { t } = useTranslation();
  const [lock, setLock] = useState<CareerLock>();
  const dismissLock = useCallback(() => setLock(undefined), []);
  const { victories, collection, choice } = profile;
  const next = findNextCareerFoe({ victories });
  const region = next?.region ?? careerRegions.at(-1)!;
  const deckId = careerDeckPreference.read(CareerScope.JOURNEY.value);
  const deck = collection.decks.find((entry) => entry.id === deckId) ?? collection.decks[0];
  const sealed = Object.values(collection.packs).reduce((sum, count) => sum + count, 0);
  const goTo = (section: CareerSection, id?: string) => () => onNavigate({ section, id });
  const openJourney = goTo(CareerSection.JOURNEY.value);
  const { won, total, isComplete } = getCareerJourneyProgress({ victories });
  const leagueLock = isComplete ? undefined : t("career.league.locked", { won, total });

  function guard({ service, title, open }: GuardParams) {
    if (isCareerServiceOpen({ service: service.value, victories })) {
      return { onClick: open };
    }
    const lockText = getCareerLockText({ service, title, t });
    return { lockText, onClick: () => setLock({ text: lockText }) };
  }

  return (
    <div className="career-home">
      <CareerCityBackdrop victories={victories} />
      <div className="career-home__body">
        <div className="career-home__notes">
          <CareerMissionStrip profile={profile} onClick={onOpenMissions} />
          {choice ? <CareerPendingChoice choice={choice} busy={busy} onChoose={onChooseCard} /> : null}
        </div>
        <CareerFeaturedCard deck={deck} owned={collection.cards} />
        <div className="career-home__notice">
          <CareerNoticeSlot />
          {lock ? <CareerHomeLock lock={lock} onDismiss={dismissLock} /> : null}
        </div>
        <nav className="career-home__menu" aria-label={t("career.mode.name")} onKeyDown={moveMenuFocus}>
          <button
            type="button"
            className="career-stage"
            onClick={() => {
              playSound("nav");
              openJourney();
            }}
          >
            {next ? <strong>{getCareerStageNumber(next)}</strong> : null}
            <span>{next ? next.region.name : t("career.trail.regions")}</span>
            <HudIcon name="next" size={18} />
          </button>
          <CareerModeTile
            picture="journey"
            still={getCareerRegionTilePath({ region })}
            title={t("career.tab.journey")}
            action={next ? t("career.fight.against", { name: next.foe.name }) : t("career.trail.regions")}
            rivalName={next?.foe.name}
            onClick={next ? goTo(CareerSection.FIGHT.value, next.foe.id) : openJourney}
          />
          <CareerModeTile
            picture="league"
            still="/career-trail/tiles/city/ranked.webp"
            title={t("career.tab.league")}
            count={isComplete && league.entry ? countLeagueBoosters({ entry: league.entry }) : undefined}
            lockProgress={leagueLock ? `${won}/${total}` : undefined}
            lockText={leagueLock}
            onClick={leagueLock ? () => setLock({ text: leagueLock }) : goTo(CareerSection.LEAGUE.value)}
          />
          <CareerModeTile
            picture="arena"
            still="/career-trail/tiles/city/arena.webp"
            title={t("career.service.arena")}
            {...guard({
              service: CareerService.ARENA,
              title: t("career.service.arena"),
              open: goTo(CareerSection.ARENA.value),
            })}
          />
          <CareerModeTile
            picture="arena"
            still={getCityStillPath({ name: "shop" })}
            title={t("careerFriends.title")}
            onClick={goTo(CareerSection.FRIENDS.value)}
          />
          <CareerHomeTile icon="decks" title={t("career.home.decks")} onClick={goTo(CareerSection.DECKS.value)} />
          <CareerHomeTile icon="shop" title={t("career.tab.shop")} onClick={goTo(CareerSection.SHOP.value)} />
          <CareerHomeTile
            icon="booster"
            packIds={Object.keys(collection.packs).slice(-3)}
            title={t("career.home.boosters")}
            count={sealed}
            onClick={goTo(CareerSection.BOOSTERS.value)}
          />
          <CareerHomeTile
            icon="lab"
            title={t("career.home.lab")}
            {...guard({
              service: CareerService.LAB,
              title: t("career.home.lab"),
              open: goTo(CareerSection.LAB.value),
            })}
          />
        </nav>
      </div>
    </div>
  );
}
