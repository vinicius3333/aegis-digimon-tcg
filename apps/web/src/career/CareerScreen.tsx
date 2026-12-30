import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import type { CareerCounts, CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import type { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import { CareerLeagueLocked } from "@/career/league/CareerLeagueLocked";
import { useCallback, useEffect, useRef, useState } from "react";
import { CareerArena } from "@/career/arena/CareerArena";
import { CareerBoosters } from "@/career/boosters/CareerBoosters";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import type { CareerOpeningOrder } from "@/career/boosters/CareerOpeningOrder";
import { careerApi } from "@/career/careerApi";
import { CareerCards } from "@/career/cards/CareerCards";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDecks } from "@/career/decks/CareerDecks";
import { listCareerFormats } from "@/career/decks/listCareerFormats";
import { CareerFight } from "@/career/fight/CareerFight";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { CareerFriends } from "@/career/friends/CareerFriends";
import { CareerHome } from "@/career/home/CareerHome";
import { CareerJourney } from "@/career/journey/CareerJourney";
import { CareerLab } from "@/career/lab/CareerLab";
import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";
import { CareerLeaguePage } from "@/career/league/CareerLeaguePage";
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

type StarterOpening = { starter: CareerShopStarter; scope: CareerScope; isReplay?: boolean };

type NavigationParams = { next: CareerRoute; nextOpening?: CareerOpening; nextStarter?: StarterOpening };

type ContentParams = { profile: CareerProfile; league: CareerState["league"] };

type Props = {
  route: CareerRoute;
  signedIn: boolean;
  site: CareerSite;
  accountDecks: readonly DeckListing[];
  onExit: () => void;
  onNavigate: (route: CareerRoute) => void;
  onSignIn: () => void;
  onFight: (fight: { foeId: string; deckId: string }) => void;
  onLeagueGame: (game: CareerLeagueGame) => void;
  onFriendGame: (game: CareerFriendGame) => void;
};

export function CareerScreen({
  route,
  signedIn,
  site,
  accountDecks,
  onExit,
  onNavigate: navigate,
  onSignIn,
  onFight,
  onLeagueGame,
  onFriendGame,
}: Props) {
  useCareerMusic();
  const { t } = useTranslation();
  const page = useRef<HTMLElement>(null);
  const leaveGuard = useRef<CareerLeaveGuard>(undefined);
  const { state, loadFailed, error, busy, load, run, clearError } = useCareer({ enabled: signedIn });
  const [notice, setNotice] = useState<CareerNoticeMessage>();
  const [isBoardOpen, setIsBoardOpen] = useState(false);
  const [origin, setOrigin] = useState<CareerSection>(CareerSection.CITY.value);
  const [starterOpening, setStarterOpening] = useState<StarterOpening>();
  const [opening, setOpening] = useState<CareerOpening>();
  const dismissNotice = useCallback(() => setNotice(undefined), []);
  const { section, id } = route;
  const savedProfile = state?.profile;
  const isStarted = Boolean(savedProfile);
  const isInLeague = Boolean(state?.league.entry);
  const isLeagueStarter = section === CareerSection.LEAGUE_STARTER.value;
  const isLeaguePage =
    isLeagueStarter || section === CareerSection.LEAGUE.value || section === CareerSection.LEAGUE_DECKS.value;
  const journeyProgress = isLeaguePage && savedProfile ? getCareerJourneyProgress(savedProfile) : undefined;
  const leagueLock = journeyProgress?.isComplete ? undefined : journeyProgress;

  useEffect(() => {
    if (page.current) {
      page.current.scrollTop = 0;
    }
  }, [section, id, isStarted, isInLeague]);

  function showStarter(nextStarter: StarterOpening) {
    const product = Object.values(CareerShopStarter).find((entry) => entry.value === nextStarter.starter)!;
    const destination =
      nextStarter.scope === CareerScope.LEAGUE.value ? CareerSection.LEAGUE_STARTER : CareerSection.STARTER;
    void goTo({ next: { section: destination.value, id: product.productId }, nextStarter });
  }

  function goTo({ next, nextOpening, nextStarter }: NavigationParams) {
    return changeCareerScreen(() => {
      setOrigin(section);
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

  function exitCareer() {
    requestLeave(onExit);
  }

  const showMessage: ShowCareerNotice = (message, isWarning) => setNotice({ message, isWarning });

  function getOwnedCards(scope: CareerScope): CareerCounts {
    const collection = scope === CareerScope.LEAGUE.value ? state?.league.entry?.collection : savedProfile?.collection;
    return collection?.cards ?? {};
  }

  async function openPacks(order: CareerOpeningOrder) {
    const { scope, productId } = order;
    const owned = getOwnedCards(scope);
    await run(async () => {
      const { packs, state: next } = await careerApi.openPacks(order);
      const newCardIds = new Set(packs.flat().flatMap(({ cardId }) => (owned[cardId] ? [] : [cardId])));
      await goTo({
        next: { section: CareerSection.BOOSTERS.value },
        nextOpening: { scope, productId, packs, newCardIds },
      });
      return next;
    });
  }

  async function start(starter: CareerStarter) {
    if (await run(() => careerApi.start(starter))) {
      homeCareerRecord.clear();
      showStarter({ starter, scope: CareerScope.JOURNEY.value });
      document.getElementById("aegis-main")?.focus();
    }
  }

  function renderContent({ profile, league }: ContentParams) {
    const { victories, collection } = profile;
    if (leagueLock) {
      return <CareerLeagueLocked won={leagueLock.won} total={leagueLock.total} onNavigate={onNavigate} />;
    }
    const shared = { profile, busy, run, onNotice: showMessage };
    const chooseCard = (cardId: string) => void run(() => careerApi.chooseCard(cardId));
    const rival = findCareerFoe(id ?? "");
    const formats = listCareerFormats({ victories });
    const currentFormat = findNextCareerFoe({ victories })?.region.format ?? formats.at(-1)!;
    const leaguePage = (
      <CareerLeaguePage
        desk={section === CareerSection.LEAGUE.value ? id : undefined}
        onStarter={(starter) => showStarter({ starter, scope: CareerScope.LEAGUE.value })}
        accountDecks={accountDecks}
        league={league}
        profile={profile}
        busy={busy}
        run={run}
        onNavigate={onNavigate}
        onOpenPacks={(order) => void openPacks(order)}
        onPlay={onLeagueGame}
      />
    );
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
            league={league}
            busy={busy}
            onNavigate={onNavigate}
            onOpenMissions={() => setIsBoardOpen(true)}
            onChooseCard={chooseCard}
          />
        );
      case CareerSection.LAB.value:
        return <CareerLab {...shared} onNavigate={onNavigate} />;
      case CareerSection.ARENA.value:
        return <CareerArena profile={profile} onNavigate={onNavigate} />;
      case CareerSection.FRIENDS.value:
        return <CareerFriends key={id} code={id} {...shared} onNavigate={onNavigate} onFriendGame={onFriendGame} />;
      case CareerSection.FIGHT.value:
        return rival ? (
          <CareerFight key={rival.foe.id} {...rival} profile={profile} onNavigate={onNavigate} onFight={onFight} />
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
            onChooseCard={chooseCard}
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
            onStarter={(starter, isReplay) => showStarter({ starter, scope: CareerScope.JOURNEY.value, isReplay })}
          />
        );
      case CareerSection.BOOSTERS.value:
        return (
          <CareerSealedPage
            packs={collection.packs}
            busy={busy}
            onOpen={(order) => void openPacks({ ...order, scope: CareerScope.JOURNEY.value })}
            onShop={() => onNavigate({ section: CareerSection.SHOP.value })}
          />
        );
      case CareerSection.CARDS.value:
        return <CareerCards {...shared} onNavigate={onNavigate} />;
      case CareerSection.DECKS.value:
        return (
          <CareerDecks
            scope={CareerScope.JOURNEY.value}
            id={id}
            profile={profile}
            collection={collection}
            formats={formats}
            getFormat={() => currentFormat}
            busy={busy}
            run={run}
            accountDecks={accountDecks}
            leaveGuard={leaveGuard}
            onNotice={showMessage}
            onNavigate={onNavigate}
          />
        );
      case CareerSection.LEAGUE_STARTER.value:
      case CareerSection.LEAGUE.value:
        return leaguePage;
      case CareerSection.LEAGUE_DECKS.value:
        return league.entry ? (
          <CareerDecks
            key={league.season}
            season={league.season}
            scope={CareerScope.LEAGUE.value}
            id={id}
            collection={league.entry.collection}
            journeyDecks={collection.decks}
            formats={[CareerLeagueBand.STANDARD.value]}
            getFormat={() => CareerLeagueBand.STANDARD.value}
            busy={busy}
            run={run}
            accountDecks={accountDecks}
            leaveGuard={leaveGuard}
            onNotice={showMessage}
            onNavigate={onNavigate}
          />
        ) : (
          leaguePage
        );
    }
  }

  function renderBody() {
    if (!signedIn) {
      return (
        <CareerWelcome line={t("career.place.welcome")}>
          <CareerButton isMain onClick={onSignIn}>
            {t("nav.signIn")}
          </CareerButton>
        </CareerWelcome>
      );
    }
    if (!state) {
      return (
        <CareerNotice still="stage-new">
          <p>{loadFailed ? t("career.loadFailed") : t("common.loading")}</p>
          {loadFailed ? (
            <CareerButton isMain onClick={() => void load()}>
              {t("career.retry")}
            </CareerButton>
          ) : null}
        </CareerNotice>
      );
    }
    return state.profile ? (
      renderContent({ profile: state.profile, league: state.league })
    ) : (
      <CareerStart busy={busy} onStart={(starter) => void start(starter)} />
    );
  }

  const product =
    section === CareerSection.STARTER.value || isLeagueStarter
      ? Object.values(CareerShopStarter).find((entry) => entry.productId === id)
      : undefined;
  const starterScope = isLeagueStarter ? CareerScope.LEAGUE.value : CareerScope.JOURNEY.value;
  const ownsStarter =
    product &&
    (isLeagueStarter
      ? !leagueLock && state?.league.entry?.starter === product.value
      : savedProfile?.starters.includes(product.value));
  const selectedStarter =
    starterOpening?.scope === starterScope && starterOpening.starter === product?.value ? starterOpening : undefined;
  const isOpeningPacks = opening !== undefined && section === CareerSection.BOOSTERS.value;
  const place = getCareerPlace({
    route:
      leagueLock || (isLeaguePage && !isInLeague) || (isLeagueStarter && !ownsStarter)
        ? { section: CareerSection.LEAGUE.value }
        : route,
    origin,
    openingScope: isOpeningPacks ? opening.scope : undefined,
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
          key={`${starterScope}-${product.productId}`}
          scope={starterScope}
          product={product}
          owned={getOwnedCards(starterScope)}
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
      >
        {isOpeningPacks ? (
          <CareerBoosters
            opening={opening}
            owned={getOwnedCards(opening.scope)}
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
      </CareerShell>
    </CareerNoticeStage>
  );
}
