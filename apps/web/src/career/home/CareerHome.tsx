import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerRegionCleared } from "@aegis/shared/career/isCareerRegionCleared";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useCallback, useState } from "react";
import { CareerDailyRivalButton } from "@/career/daily/CareerDailyRivalButton";
import { dailyFightId } from "@/career/daily/dailyFightId";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerCityBackdrop } from "@/career/city/scene/CareerCityBackdrop";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { CareerStroll } from "@/career/home/CareerStroll";
import { CareerStrollButton } from "@/career/home/CareerStrollButton";
import { careerFriendsScene } from "@/career/friends/careerFriendsScene";
import { CareerGuideButton } from "@/career/guide/CareerGuideButton";
import { CareerArenaTile } from "@/career/home/CareerArenaTile";
import { CareerFeaturedCard } from "@/career/home/CareerFeaturedCard";
import { getCareerRegionTilePath } from "@/career/getCareerRegionTilePath";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { CareerHomeLock } from "@/career/home/CareerHomeLock";
import { CareerHomeTile } from "@/career/home/CareerHomeTile";
import type { CareerLock } from "@/career/home/CareerLock";
import { CareerMissionStrip } from "@/career/home/CareerMissionStrip";
import { CareerModeTile } from "@/career/home/CareerModeTile";
import { getCareerLockText } from "@/career/home/getCareerLockText";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import { CareerPendingChoice } from "@/career/result/CareerPendingChoice";
import type { CareerKeptService } from "@/career/shell/CareerKeptService";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { changeCareerScreen } from "@/career/shell/changeCareerScreen";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/home/home.css";

type GuardParams = { service: CareerKeptService; title: string; open: () => void };

type Props = {
  profile: CareerProfile;
  busy: boolean;
  onNavigate: (route: CareerRoute) => void;
  onOpenMissions: () => void;
  onOpenGuide: () => void;
  onChoosePacks: (choice: CareerPackChoice) => Promise<boolean>;
  onOpenPacks: (packs: readonly CareerPackOrder[]) => void;
};

export function CareerHome({
  profile,
  busy,
  onNavigate,
  onOpenMissions,
  onOpenGuide,
  onChoosePacks,
  onOpenPacks,
}: Props) {
  const { t } = useTranslation();
  const [lock, setLock] = useState<CareerLock>();
  const [isStrolling, setIsStrolling] = useState(false);
  const dismissLock = useCallback(() => setLock(undefined), []);
  const { victories, collection, dailyRival } = profile;
  const next = findNextCareerFoe({ victories });
  const unlocks = listCareerUnlocks(profile);
  const isArenaMain = !next || isCareerRegionCleared({ region: careerRegions[0]!, victories: unlocks });
  const deckId = careerDeckPreference.read();
  const deck = collection.decks.find((entry) => entry.id === deckId) ?? collection.decks[0];
  const sealed = Object.values(collection.packs).reduce((sum, count) => sum + count, 0);
  const goTo = (section: CareerSection, id?: string) => () => onNavigate({ section, id });
  const openJourney = goTo(CareerSection.JOURNEY.value);

  function guard({ service, title, open }: GuardParams) {
    if (isCareerServiceOpen({ service: service.value, victories: unlocks })) {
      return { onClick: open };
    }
    const lockText = getCareerLockText({ service, title, profile, t });
    return { lockText, onClick: () => setLock({ text: lockText }) };
  }

  const changeStroll = (isNext: boolean) => void changeCareerScreen(() => setIsStrolling(isNext));

  if (isStrolling) {
    return <CareerStroll victories={victories} onClose={() => changeStroll(false)} />;
  }

  return (
    <div className="career-home">
      <div className="career-home__body">
        <div className="career-home__notes">
          <CareerMissionStrip profile={profile} onClick={onOpenMissions} />
          {dailyRival ? (
            <CareerDailyRivalButton daily={dailyRival} onClick={goTo(CareerSection.FIGHT.value, dailyFightId)} />
          ) : null}
          <CareerGuideButton onClick={onOpenGuide} />
          {victories.length > 0 ? <CareerStrollButton onClick={() => changeStroll(true)} /> : null}
          <CareerPendingChoice
            foeId={profile.choice?.foeId}
            profile={profile}
            busy={busy}
            onChoosePacks={onChoosePacks}
            onOpenPacks={onOpenPacks}
          />
        </div>
        <CareerFeaturedCard deck={deck} owned={collection.cards} />
        <div className="career-home__notice">
          <CareerNoticeSlot />
          {lock ? <CareerHomeLock lock={lock} onDismiss={dismissLock} /> : null}
        </div>
        <nav
          className="career-home__menu"
          data-pair={(next && isArenaMain) || undefined}
          aria-label={t("career.mode.name")}
          onKeyDown={moveMenuFocus}
        >
          {next ? (
            <>
              <button
                type="button"
                className="career-stage"
                onClick={() => {
                  playSound("nav");
                  openJourney();
                }}
              >
                <strong>{getCareerStageNumber(next)}</strong>
                <span>{next.region.name}</span>
                <HudIcon name="next" size={18} />
              </button>
              <CareerModeTile
                still={getCareerRegionTilePath({ region: next.region })}
                title={t("career.tab.journey")}
                action={t("career.fight.against", { name: next.foe.name })}
                rivalName={next.foe.name}
                onClick={goTo(CareerSection.FIGHT.value, next.foe.id)}
              />
            </>
          ) : null}
          <CareerArenaTile run={profile.roguelike} isHero={isArenaMain} onClick={goTo(CareerSection.ROGUELIKE.value)} />
          {next ? null : (
            <CareerModeTile
              still={getCareerRegionTilePath({ region: careerRegions.at(-1)! })}
              title={t("career.tab.journey")}
              onClick={openJourney}
            />
          )}
          <CareerModeTile
            still={careerFriendsScene}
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
      <CareerCityBackdrop victories={victories} />
    </div>
  );
}
