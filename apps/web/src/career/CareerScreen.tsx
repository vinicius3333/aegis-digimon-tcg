import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import type { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useCallback, useEffect, useRef, useState } from "react";
import { CareerBoosters } from "@/career/boosters/CareerBoosters";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import { createCareerOpening } from "@/career/boosters/createCareerOpening";
import { openCareerPacks } from "@/career/boosters/openCareerPacks";
import { careerApi } from "@/career/careerApi";
import { CareerCards } from "@/career/cards/CareerCards";
import type { CareerRivalMatch } from "@/career/CareerRivalMatch";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { dailyFightId } from "@/career/daily/dailyFightId";
import { CareerDecks } from "@/career/decks/CareerDecks";
import { listCareerFormats } from "@/career/decks/listCareerFormats";
import { CareerFight } from "@/career/fight/CareerFight";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { CareerFriends } from "@/career/friends/CareerFriends";
import { CareerGuide } from "@/career/guide/CareerGuide";
import { CareerGuideMode } from "@/career/guide/CareerGuideMode";
import { careerGuidePreference } from "@/career/guide/careerGuidePreference";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { findDueCareerGuide } from "@/career/guide/findDueCareerGuide";
import { getCareerGuideRoute } from "@/career/guide/getCareerGuideRoute";
import { CareerHome } from "@/career/home/CareerHome";
import { CareerJourney } from "@/career/journey/CareerJourney";
import { CareerLab } from "@/career/lab/CareerLab";
import { CareerRoguelike } from "@/career/roguelike/CareerRoguelike";
import { RoguelikeDecks } from "@/career/roguelike/RoguelikeDecks";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { CareerResult } from "@/career/result/CareerResult";
import { CareerButton } from "@/career/shell/CareerButton";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import { CareerMissionBoard } from "@/career/shell/CareerMissionBoard";
import { CareerNotice } from "@/career/shell/CareerNotice";
import { changeCareerScreen } from "@/career/shell/changeCareerScreen";
import { CareerShell } from "@/career/shell/CareerShell";
import type { CareerSite } from "@/career/shell/CareerSite";
import type { CareerNoticeMessage } from "@/career/shell/CareerNoticeMessage";
import { CareerNoticeStage } from "@/career/shell/CareerNoticeStage";
import { CareerToast } from "@/career/shell/CareerToast";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import { getCareerPlace } from "@/career/shell/getCareerPlace";
import { CareerSealedPage } from "@/career/shop/CareerSealedPage";
import { ShopShelf } from "@/career/shop/ShopShelf";
import { CareerShop } from "@/career/shop/CareerShop";
import { CareerStart } from "@/career/start/CareerStart";
import { CareerStarterOpening } from "@/career/start/CareerStarterOpening";
import { CareerWelcome } from "@/career/start/CareerWelcome";
import { useCareer } from "@/career/useCareer";
import { useCareerMusic } from "@/career/useCareerMusic";
import type { DeckListing } from "@/game/decks";
import { homeCareerRecord } from "@/home/homeCareerRecord";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/career.css";

type StarterOpening = { starter: CareerShopStarter; isReplay?: boolean };

type OpenGuide = { mode: CareerGuideMode; section: CareerSection };

type NavigationParams = { next: CareerRoute; nextOpening?: CareerOpening; nextStarter?: StarterOpening };

type Props = {
  route: CareerRoute;
  signedIn: boolean;
  site: CareerSite;
  accountDecks: readonly DeckListing[];
  onExit: () => void;
  onNavigate: (route: CareerRoute) => void;
  onSignIn: () => void;
  onAccountRetry?: () => void;
  onFight: (match: CareerRivalMatch) => void;
  onFriendGame: (game: CareerFriendGame) => void;
  onArena: (deckId: string) => void;
};

export function CareerScreen({
  route,
  signedIn,
  site,
  accountDecks,
  onExit,
  onNavigate: navigate,
  onSignIn,
  onAccountRetry,
  onFight,
  onFriendGame,
  onArena,
}: Props) {
  useCareerMusic();
  const { t } = useTranslation();
  const page = useRef<HTMLElement>(null);
  const leaveGuard = useRef<CareerLeaveGuard>(undefined);
  const { state, loadFailed, error, busy, load, run, clearError } = useCareer({ enabled: signedIn });
  const [notice, setNotice] = useState<CareerNoticeMessage>();
  const [isBoardOpen, setIsBoardOpen] = useState(false);
  const [guide, setGuide] = useState<OpenGuide>();
  const [origin, setOrigin] = useState<CareerSection>(CareerSection.CITY.value);
  const [starterOpening, setStarterOpening] = useState<StarterOpening>();
  const [opening, setOpening] = useState<CareerOpening>();
  const dismissNotice = useCallback(() => setNotice(undefined), []);
  const { section, id } = route;
  const savedProfile = state?.profile;
  const isStarted = Boolean(savedProfile);

  useEffect(() => {
    if (page.current) {
      page.current.scrollTop = 0;
    }
  }, [section, id, isStarted]);

  useEffect(() => {
    const mode =
      savedProfile && !starterOpening
        ? findDueCareerGuide({ route: { section, id }, profile: savedProfile })
        : undefined;
    if (mode) {
      careerGuidePreference.markShown(mode);
      setGuide({ mode, section });
    }
  }, [section, id, savedProfile, starterOpening]);

  function showStarter(nextStarter: StarterOpening) {
    const product = Object.values(CareerShopStarter).find((entry) => entry.value === nextStarter.starter)!;
    void goTo({ next: { section: CareerSection.STARTER.value, id: product.productId }, nextStarter });
  }

  function goTo({ next, nextOpening, nextStarter }: NavigationParams) {
    return changeCareerScreen(() => {
      setOrigin(section);
      setGuide(undefined);
      setOpening(nextOpening);
      setStarterOpening(nextStarter);
      navigate(next);
    });
  }

  function onNavigate(next: CareerRoute) {
    void goTo({ next });
  }

  function requestLeave(leave: () => void) {
    if (leaveGuard.current) {
      leaveGuard.current(leave);
    } else {
      leave();
    }
  }

  function leaveTo(next: CareerRoute) {
    requestLeave(() => onNavigate(next));
  }

  function openGuide() {
    setGuide({ mode: CareerGuideMode.TOPICS.value, section });
  }

  function goFromGuide(topic: CareerGuideTopic) {
    const next = getCareerGuideRoute({ topic, victories: savedProfile?.victories ?? [] });
    if (topic === CareerGuideTopic.ARENA.value) {
      careerGuidePreference.markShown(CareerGuideMode.ARENA_INTRO.value);
    }
    if (next && (next.section !== section || next.id !== id)) {
      leaveTo(next);
      return;
    }
    setGuide(undefined);
    setIsBoardOpen(!next);
  }

  function exitCareer() {
    requestLeave(onExit);
  }

  const showMessage: ShowCareerNotice = (message, isWarning) => setNotice({ message, isWarning });

  async function openPacks(packs: readonly CareerPackOrder[]) {
    const before = state?.profile?.collection;
    await run(async () => {
      const { lots, state: next, sealedCount } = await openCareerPacks(packs);
      const after = next.profile?.collection;
      if (sealedCount > 0) {
        void load();
      }
      if (before && after) {
        await goTo({
          next: { section: CareerSection.BOOSTERS.value },
          nextOpening: createCareerOpening({ lots, sealedCount, before, after }),
        });
      }
      return next;
    });
  }

  async function start(starter: CareerStarter) {
    setStarterOpening({ starter });
    if (await run(() => careerApi.start(starter))) {
      homeCareerRecord.clear();
      careerGuidePreference.clear();
      showStarter({ starter });
      document.getElementById("aegis-main")?.focus();
    }
  }

  function renderContent(profile: CareerProfile) {
    const { victories, collection } = profile;
    const shared = { profile, busy, run, onNotice: showMessage };
    const choosePacks = async (choice: CareerPackChoice) => Boolean(await run(() => careerApi.choosePacks(choice)));
    const daily = id === dailyFightId ? profile.dailyRival : undefined;
    const rival = findCareerFoe(daily?.foeId ?? id);
    const formats = listCareerFormats({ victories });
    const currentFormat = findNextCareerFoe({ victories })?.region.format ?? formats.at(-1)!;
    const journey = (
      <CareerJourney
        key={id}
        victories={victories}
        goals={profile.goals}
        regionId={id}
        onSelectFoe={(foeId) => onNavigate({ section: CareerSection.FIGHT.value, id: foeId })}
      />
    );
    switch (section) {
      case CareerSection.CITY.value:
        return (
          <CareerHome
            profile={profile}
            busy={busy}
            onNavigate={onNavigate}
            onOpenMissions={() => setIsBoardOpen(true)}
            onOpenGuide={openGuide}
            onChoosePacks={choosePacks}
            onOpenPacks={(packs) => void openPacks(packs)}
          />
        );
      case CareerSection.LAB.value:
        return <CareerLab {...shared} onNavigate={onNavigate} />;
      case CareerSection.ROGUELIKE_DECKS.value:
        return (
          <RoguelikeDecks
            id={id}
            {...shared}
            accountDecks={accountDecks}
            leaveGuard={leaveGuard}
            onNavigate={onNavigate}
          />
        );
      case CareerSection.ROGUELIKE.value:
        return <CareerRoguelike matchId={id} {...shared} onReload={load} onNavigate={onNavigate} onPlay={onArena} />;
      case CareerSection.FRIENDS.value:
        return <CareerFriends key={id} code={id} {...shared} onNavigate={onNavigate} onFriendGame={onFriendGame} />;
      case CareerSection.FIGHT.value:
        return rival ? (
          <CareerFight key={id} {...rival} profile={profile} daily={daily} onNavigate={onNavigate} onFight={onFight} />
        ) : (
          journey
        );
      case CareerSection.JOURNEY.value:
        return journey;
      case CareerSection.RESULT.value:
        return (
          <CareerResult
            key={id}
            matchId={id ?? ""}
            profile={profile}
            busy={busy}
            onReload={load}
            onNavigate={onNavigate}
            onChoosePacks={choosePacks}
            onOpenPacks={(packs) => void openPacks(packs)}
          />
        );
      case CareerSection.STARTER.value:
      case CareerSection.SHOP.value:
        return (
          <CareerShop
            {...shared}
            initialShelf={
              origin === CareerSection.STARTER.value || section === CareerSection.STARTER.value || starterOpening
                ? ShopShelf.STARTERS.value
                : undefined
            }
            onNavigate={onNavigate}
            onStarter={(starter, isReplay) => showStarter({ starter, isReplay })}
          />
        );
      case CareerSection.BOOSTERS.value:
        return (
          <CareerSealedPage
            packs={collection.packs}
            busy={busy}
            onOpen={(packs) => void openPacks(packs)}
            onShop={() => onNavigate({ section: CareerSection.SHOP.value })}
          />
        );
      case CareerSection.CARDS.value:
        return <CareerCards {...shared} onNavigate={onNavigate} />;
      case CareerSection.DECKS.value:
        return (
          <CareerDecks
            id={id}
            profile={profile}
            collection={collection}
            formats={formats}
            format={currentFormat}
            busy={busy}
            run={run}
            accountDecks={accountDecks}
            leaveGuard={leaveGuard}
            onNotice={showMessage}
            onNavigate={onNavigate}
          />
        );
    }
  }

  function renderBody() {
    if (!signedIn && !onAccountRetry) {
      return (
        <CareerWelcome line={t("career.place.welcome")}>
          <CareerButton isMain onClick={onSignIn}>
            {t("nav.signIn")}
          </CareerButton>
        </CareerWelcome>
      );
    }
    if (!state) {
      const hasFailed = loadFailed || Boolean(onAccountRetry);
      return (
        <CareerNotice still="stage-new">
          <p>{hasFailed ? t("career.loadFailed") : t("common.loading")}</p>
          {hasFailed ? (
            <CareerButton isMain onClick={() => (onAccountRetry ? onAccountRetry() : void load())}>
              {t("career.retry")}
            </CareerButton>
          ) : null}
        </CareerNotice>
      );
    }
    return state.profile ? (
      renderContent(state.profile)
    ) : (
      <CareerStart busy={busy} onStart={(starter) => void start(starter)} />
    );
  }

  const product =
    section === CareerSection.STARTER.value
      ? Object.values(CareerShopStarter).find((entry) => entry.productId === id)
      : undefined;
  const ownsStarter = product && savedProfile?.starters.includes(product.value);
  const selectedStarter = starterOpening?.starter === product?.value ? starterOpening : undefined;
  const isOpeningPacks = opening !== undefined && section === CareerSection.BOOSTERS.value;
  const place = getCareerPlace({
    route,
    origin,
    isOpeningPacks,
    state,
    t,
  });

  function renderNotice() {
    if (error) {
      const message = t(error, { count: careerDeckLimits.decksPerCollection });
      return <CareerToast isProblem notice={{ message }} onDismiss={clearError} />;
    }
    return notice ? <CareerToast notice={notice} onDismiss={dismissNotice} /> : null;
  }

  if (product && ownsStarter) {
    return (
      <CareerShell
        immersive
        route={route}
        place={place}
        profile={savedProfile}
        site={site}
        onExit={exitCareer}
        onNavigate={leaveTo}
      >
        <CareerStarterOpening
          key={product.productId}
          product={product}
          owned={savedProfile?.collection.cards ?? {}}
          isReplay={selectedStarter?.isReplay ?? true}
          onClose={() => onNavigate(place.back ?? { section: CareerSection.CITY.value })}
        />
      </CareerShell>
    );
  }

  return (
    <CareerNoticeStage notice={renderNotice()} preferFloating={!error && !notice?.isWarning}>
      <CareerShell
        route={route}
        place={place}
        profile={savedProfile}
        site={site}
        onExit={exitCareer}
        onNavigate={leaveTo}
        onOpenGuide={openGuide}
      >
        {isOpeningPacks ? (
          <CareerBoosters
            opening={opening}
            owned={state?.profile?.collection.cards ?? {}}
            sealed={state?.profile?.collection.packs}
            isBusy={busy}
            onOpen={(packs) => void openPacks(packs)}
            onShop={() => onNavigate({ section: CareerSection.SHOP.value })}
            onBack={() => onNavigate(place.back ?? { section: CareerSection.CITY.value })}
          />
        ) : (
          <main ref={page} className="aegis-page career-page" data-section={section}>
            {renderBody()}
          </main>
        )}
        {isBoardOpen && savedProfile ? (
          <CareerMissionBoard
            profile={savedProfile}
            busy={busy}
            run={run}
            onNotice={showMessage}
            onClose={() => setIsBoardOpen(false)}
          />
        ) : null}
        {guide?.section === section && savedProfile ? (
          <CareerGuide
            mode={guide.mode}
            profile={savedProfile}
            onGo={goFromGuide}
            onClose={() => setGuide(undefined)}
          />
        ) : null}
      </CareerShell>
    </CareerNoticeStage>
  );
}
