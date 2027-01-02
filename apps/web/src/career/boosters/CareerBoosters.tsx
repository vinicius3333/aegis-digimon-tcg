import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerLivePack } from "@/career/boosters/CareerLivePack";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import { CareerOpeningResults } from "@/career/boosters/CareerOpeningResults";
import { findPullLight } from "@/career/boosters/findPullLight";
import { firstOpeningStep } from "@/career/boosters/firstOpeningStep";
import { getNextOpeningStep } from "@/career/boosters/getNextOpeningStep";
import { getRevealPause } from "@/career/boosters/getRevealPause";
import type { OpeningMove } from "@/career/boosters/OpeningMove";
import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { openingPreference } from "@/career/boosters/openingPreference";
import { planCareerReveals } from "@/career/boosters/planCareerReveals";
import { useOpeningSounds } from "@/career/boosters/useOpeningSounds";
import { useSoloStageArea } from "@/career/boosters/useSoloStageArea";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { CareerStarterBox } from "@/career/start/CareerStarterBox";
import { CareerStarterStage } from "@/career/start/CareerStarterStage";
import { motionPreference } from "@/design/motion/motionPreference";
import { getCardFinish } from "@/design/webglCard/getCardFinish";
import { isWebGlAvailable } from "@/game/arena3d/isWebGlAvailable";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { createLazyComponent } from "@/net/createLazyComponent";
import { createCarouselState } from "@/packOpening/carousel/createCarouselState";
import { getPackRarityKey } from "@/packOpening/getPackRarityKey";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";
import { hasCardSuspense } from "@/packOpening/scene/hasCardSuspense";
import "@/career/boosters/boosters.css";

const PackOpeningScene = createLazyComponent({
  load: () => import("@/packOpening/scene/PackOpeningScene"),
  pick: (module) => module.PackOpeningScene,
});

const SCENE_START_DELAY_MS = 450;
const SCENE_WAIT_LIMIT_MS = 4000;
const LATER_LOT_RATE = 2.2;
const CHARGE_SECONDS = 1.4;
const BURST_SECONDS = 1.7;
const NO_CARDS: readonly PackCard[] = [];

const { CHOOSING, CHARGING, BURST, REVEALING, SUMMARY } = PackOpeningPhase;

type Props = {
  opening: CareerOpening;
  owned: CareerCounts;
  sealed?: CareerCounts;
  isBusy?: boolean;
  onOpen?: (packs: readonly CareerPackOrder[]) => void;
  onShop?: () => void;
  onBack: () => void;
  starter?: { product: CareerShopStarterEntry; summary: ReactNode; totals: ReactNode; counts: CareerCounts };
};

export function CareerBoosters({
  opening,
  owned,
  sealed = {},
  isBusy = false,
  onOpen = () => undefined,
  onShop = () => undefined,
  onBack,
  starter,
}: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { lots } = opening;
  const reveals = useMemo(() => planCareerReveals(lots), [lots]);
  const isBatch = lots.length > 1 || lots[0]!.packs.length > 1;
  const { skipAnimations, foil } = openingPreference.useOptions();
  const isReduced = motionPreference.useReduced();
  const canShowScene = useMemo(isWebGlAvailable, []);
  const [starterCover, setStarterCover] = useState<HTMLCanvasElement>();
  const [isSceneLate, setIsSceneLate] = useState(false);
  const hasScene = canShowScene && !isReduced && !skipAnimations && !isSceneLate;
  const isInstant = skipAnimations || (isReduced && isBatch);
  const [step, move] = useReducer(
    (state: OpeningStep, next: OpeningMove) =>
      getNextOpeningStep({ step: state, move: next, revealCounts: reveals.map(({ revealCount }) => revealCount) }),
    firstOpeningStep,
  );
  const { phase, current, revealed } = step;
  const [hasSceneStarted, setHasSceneStarted] = useState(false);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const [isWaiting, setIsWaiting] = useState(!starter);
  const [shownOpening, setShownOpening] = useState(opening);
  const root = useRef<HTMLElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const carousel = useRef(createCarouselState());
  const area = useSoloStageArea({ root, spot });
  const showReady = useCallback(() => setIsSceneReady(true), []);
  const revealNext = useCallback(() => move({ type: "advance" }), []);
  const { productId, packs, cards, revealCount, special } = reveals[current] ?? reveals[0]!;
  const upcoming = reveals[current + 1];
  const name = starter?.product.deckName ?? getCareerProductName(productId);
  const coverUrl = findBoosterProduct(productId)?.coverUrl ?? "";
  const isTearing = phase === CHARGING.value || phase === BURST.value;
  const isSceneShown = hasScene && (isTearing || phase === REVEALING.value || (Boolean(starter) && isSceneReady));
  const focusedCard = phase === REVEALING.value ? cards[revealed - 1] : undefined;
  const focusedRarityKey = getPackRarityKey(focusedCard?.rarity);
  const light = starter ? undefined : findPullLight({ card: isTearing ? special : focusedCard, productId });
  const pause =
    focusedCard && !starter && !isReduced
      ? getRevealPause({ rarity: focusedCard.rarity, isSpecial: light !== undefined, isBatch })
      : undefined;

  useOpeningSounds({ step, rarity: focusedCard?.rarity, light });

  if (!starter && shownOpening !== opening) {
    setShownOpening(opening);
    setIsWaiting(true);
    move({ type: "restart" });
  }

  useEffect(() => {
    if (!hasScene || starter) {
      return undefined;
    }
    const timer = window.setTimeout(() => setHasSceneStarted(true), SCENE_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hasScene, starter]);

  useLayoutEffect(() => {
    if (!isWaiting) {
      return undefined;
    }
    if (hasScene && !isSceneReady) {
      const timer = window.setTimeout(() => setIsSceneLate(true), SCENE_WAIT_LIMIT_MS);
      return () => window.clearTimeout(timer);
    }
    setIsWaiting(false);
    move({ type: "open", hasScene, isInstant });
    return undefined;
  }, [isWaiting, hasScene, isSceneReady, isInstant]);

  useEffect(() => {
    if (pause === undefined) {
      return undefined;
    }
    const timer = window.setTimeout(revealNext, pause);
    return () => window.clearTimeout(timer);
  }, [pause, current, revealed, revealNext]);

  const focusMain = useCallback(() => {
    root.current?.querySelector<HTMLElement>("[data-main], .career-opening__next")?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!document.activeElement || root.current?.contains(document.activeElement)) {
      focusMain();
    }
  }, [phase, focusMain]);

  useEffect(() => {
    if (!isBusy && (!document.activeElement || document.activeElement === document.body)) {
      focusMain();
    }
  }, [phase, isBusy, focusMain]);

  useEffect(() => {
    if (isTearing && !hasScene) {
      move({ type: "advance" });
    }
  }, [isTearing, hasScene, current]);

  function getNextLabel(): string {
    if (isTearing) {
      return t("packOpening.opening");
    }
    return revealed < revealCount || upcoming ? t("packOpening.nextCard") : t("packOpening.finish");
  }

  function renderCounter() {
    if (phase === REVEALING.value) {
      return <span className="career-window career-opening__count">{`${revealed} / ${revealCount}`}</span>;
    }
    if (starter || phase === SUMMARY.value) {
      return null;
    }
    return <span className="career-window career-opening__count">{`${name} ×${packs.length}`}</span>;
  }

  if (starter && phase === SUMMARY.value) {
    return starter.summary;
  }

  return (
    <main ref={root} className="career-opening" data-phase={phase} aria-label={name}>
      <div className="career-opening__space" aria-hidden="true" />
      {hasScene && (starter ? starterCover : hasSceneStarted) && area ? (
        <div
          className="career-opening__scene"
          data-shown={isSceneShown || undefined}
          aria-hidden="true"
          inert={Boolean(starter)}
        >
          <Suspense fallback={null}>
            <PackOpeningScene
              setId={name}
              coverUrl={coverUrl}
              upcomingCoverUrl={upcoming && findBoosterProduct(upcoming.productId)?.coverUrl}
              starterCover={starterCover}
              playbackRate={getPlaybackRate({ phase, current })}
              isRapid={current > 0}
              cards={cards}
              upcomingCards={upcoming?.cards ?? NO_CARDS}
              phase={phase}
              packCount={1}
              showPacks
              carousel={carousel}
              selectedPack={0}
              revealedCount={revealed}
              reducedMotion={false}
              foilEnabled={foil}
              solo={area}
              light={light}
              onReady={showReady}
              onPhaseComplete={(next) => move({ type: next === BURST.value ? "tear" : "advance" })}
              onActivatePack={revealNext}
              onRevealNext={revealNext}
              inspectedIndex={undefined}
              onInspectCard={revealNext}
              onClearInspection={revealNext}
            />
          </Suspense>
        </div>
      ) : null}
      <div className="career-opening__frame">
        <div ref={spot} className="career-opening__spot">
          {starter && (phase === CHOOSING.value || isTearing) ? <CareerStarterStage product={starter.product} /> : null}
          {phase === CHOOSING.value || (isTearing && current === 0) ? (
            <button
              type="button"
              className="career-opening__pack"
              data-rendered={(starter && isSceneShown) || undefined}
              data-shared-pack
              aria-hidden="true"
              tabIndex={-1}
              onClick={() => setIsWaiting(true)}
            >
              {starter ? (
                <CareerStarterBox product={starter.product} onReady={setStarterCover} />
              ) : (
                <CareerLivePack coverUrl={coverUrl} isPressed={isWaiting} />
              )}
            </button>
          ) : null}
          {focusedCard && !hasScene ? (
            <div
              key={`${current}:${revealed}`}
              className="career-opening__card"
              data-special={light !== undefined || undefined}
              style={{ "--light": light?.color } as CSSProperties}
            >
              <CareerCardFace cardId={focusedCard.cardId} artId={focusedCard.artId} />
            </div>
          ) : null}
        </div>
        <footer className="career-opening__actions">
          <div className="career-opening__status" aria-live="polite">
            {focusedCard ? (
              <p
                key={`${current}:${revealed}`}
                data-held={(hasScene && hasCardSuspense(getCardFinish(focusedCard))) || undefined}
              >
                <strong>
                  {getCardName(focusedCard.cardId)}
                  {starter ? ` ×${starter.counts[focusedCard.cardId]}` : null}
                </strong>
                {focusedRarityKey ? <span>{t(focusedRarityKey)}</span> : null}
              </p>
            ) : null}
            {starter && phase === CHOOSING.value ? starter.totals : null}
            {renderCounter()}
          </div>
          {starter && phase === CHOOSING.value ? (
            <CareerButton isMain onClick={() => setIsWaiting(true)}>
              {t("career.shop.openDeck")}
            </CareerButton>
          ) : null}
        </footer>
      </div>
      {phase === SUMMARY.value ? (
        <CareerOpeningResults
          opening={opening}
          owned={owned}
          sealed={sealed}
          isBusy={isBusy}
          onOpen={onOpen}
          onShop={onShop}
          onBack={onBack}
        />
      ) : null}
      {isTearing || phase === REVEALING.value ? (
        <>
          <button type="button" className="career-opening__next" aria-label={getNextLabel()} onClick={revealNext} />
          <button
            type="button"
            className="career-window career-opening__skip"
            data-pad="back"
            onClick={() => move({ type: "finish" })}
          >
            {isTearing ? t("packOpening.skip") : t("packOpening.revealAll")}
          </button>
        </>
      ) : null}
    </main>
  );
}

type RateParams = { phase: PackOpeningPhase; current: number };

function getPlaybackRate({ phase, current }: RateParams): number {
  if (current > 0) {
    return LATER_LOT_RATE;
  }
  if (phase === CHARGING.value) {
    return CHARGING.durationSeconds / CHARGE_SECONDS;
  }
  return phase === BURST.value ? BURST.durationSeconds / BURST_SECONDS : 1;
}
