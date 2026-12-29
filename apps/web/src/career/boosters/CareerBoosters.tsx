import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerLivePack } from "@/career/boosters/CareerLivePack";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import { CareerPackCards } from "@/career/boosters/CareerPackCards";
import { firstOpeningStep } from "@/career/boosters/firstOpeningStep";
import { getNextOpeningStep } from "@/career/boosters/getNextOpeningStep";
import type { OpeningMove } from "@/career/boosters/OpeningMove";
import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { openingPreference } from "@/career/boosters/openingPreference";
import { useSoloStageArea } from "@/career/boosters/useSoloStageArea";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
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
const SEVERAL_PACKS_RATE = 4;
const CHARGE_SECONDS = 1.4;
const BURST_SECONDS = 1.7;
const NO_CARDS: readonly PackCard[] = [];

const { CHOOSING, CHARGING, BURST, REVEALING, SUMMARY } = PackOpeningPhase;

type Props = {
  opening: CareerOpening;
  owned: CareerCounts;
  onBack: () => void;
  starter?: { product: CareerShopStarterEntry; summary: ReactNode; totals: ReactNode; counts: CareerCounts };
};

export function CareerBoosters({ opening, owned, onBack, starter }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { packs, productId, newCardIds } = opening;
  const { skipAnimations, foil } = openingPreference.useOptions();
  const isReduced = motionPreference.useReduced();
  const canShowScene = useMemo(isWebGlAvailable, []);
  const [starterCover, setStarterCover] = useState<HTMLCanvasElement>();
  const [isSceneLate, setIsSceneLate] = useState(false);
  const hasScene = canShowScene && !isReduced && !skipAnimations && !isSceneLate;
  const [step, move] = useReducer(
    (state: OpeningStep, next: OpeningMove) =>
      getNextOpeningStep({ step: state, move: next, cardCount: packs[state.current]?.length ?? 0 }),
    firstOpeningStep,
  );
  const { phase, first, count, current, revealed } = step;
  const [hasSceneStarted, setHasSceneStarted] = useState(false);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const [waitingCount, setWaitingCount] = useState<number>();
  const root = useRef<HTMLElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const carousel = useRef(createCarouselState());
  const area = useSoloStageArea({ root, spot });
  const showReady = useCallback(() => setIsSceneReady(true), []);
  const revealNext = useCallback(() => move({ type: "advance" }), []);
  const cards = packs[current] ?? NO_CARDS;
  const upcomingCards = packs[current + 1] ?? NO_CARDS;
  const name = starter?.product.deckName ?? getCareerProductName(productId);
  const coverUrl = findBoosterProduct(productId)?.coverUrl ?? "";
  const packsLeft = packs.length - first;
  const isTearing = phase === CHARGING.value || phase === BURST.value;
  const isSceneShown = hasScene && (isTearing || phase === REVEALING.value || (Boolean(starter) && isSceneReady));
  const focusedCard = phase === REVEALING.value ? cards[revealed - 1] : undefined;
  const focusedRarityKey = getPackRarityKey(focusedCard?.rarity);

  useEffect(() => {
    if (!hasScene || starter) {
      return undefined;
    }
    const timer = window.setTimeout(() => setHasSceneStarted(true), SCENE_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hasScene, starter]);

  useEffect(() => {
    if (waitingCount === undefined) {
      return undefined;
    }
    function open(isStageReady: boolean) {
      setWaitingCount(undefined);
      move({ type: "open", count: waitingCount ?? 1, hasScene: isStageReady, isInstant: false });
    }
    if (isSceneReady) {
      open(true);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setIsSceneLate(true);
      open(false);
    }, SCENE_WAIT_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, [waitingCount, isSceneReady]);

  useEffect(() => {
    const focused = document.activeElement;
    if (!focused || focused === document.body || root.current?.contains(focused)) {
      root.current?.querySelector<HTMLElement>("[data-main], .career-opening__next")?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    if (isTearing && !hasScene) {
      move({ type: "finish" });
    }
  }, [isTearing, hasScene]);

  function getNextLabel(): string {
    if (isTearing) {
      return t("packOpening.opening");
    }
    return revealed < cards.length ? t("packOpening.nextCard") : t("packOpening.finish");
  }

  function openPacks(amount: number) {
    if (hasScene) {
      setWaitingCount(amount);
      return;
    }
    move({ type: "open", count: amount, hasScene: false, isInstant: skipAnimations });
  }

  function skip() {
    move({ type: isTearing && count === 1 ? "advance" : "finish" });
  }

  function continueOpening() {
    if (first + count < packs.length) {
      move({ type: "continue" });
    } else {
      onBack();
    }
  }

  function renderCounter() {
    if (phase === SUMMARY.value) {
      return null;
    }
    if (starter && !focusedCard) {
      return null;
    }
    const isCountingCards = phase === REVEALING.value;
    const counter = isCountingCards ? `${revealed} / ${cards.length}` : `${current + 1} / ${packs.length}`;
    return <span className="career-window career-opening__count">{counter}</span>;
  }

  if (starter && phase === SUMMARY.value) {
    return starter.summary;
  }

  return (
    <main ref={root} className="career-opening" data-phase={phase} aria-label={name}>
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
              starterCover={starterCover}
              playbackRate={getPlaybackRate({ phase, count })}
              isRapid={count > 1}
              cards={cards}
              upcomingCards={upcomingCards}
              phase={phase}
              packCount={1}
              showPacks
              carousel={carousel}
              selectedPack={0}
              revealedCount={revealed}
              reducedMotion={false}
              foilEnabled={foil}
              solo={area}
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
          {phase === CHOOSING.value || (isTearing && current === first) ? (
            <button
              type="button"
              className="career-opening__pack"
              data-rendered={(starter && isSceneShown) || undefined}
              data-shared-pack
              aria-hidden="true"
              tabIndex={-1}
              onClick={() => openPacks(1)}
            >
              {starter ? (
                <CareerStarterBox product={starter.product} onReady={setStarterCover} />
              ) : (
                <CareerLivePack coverUrl={coverUrl} isPressed={waitingCount !== undefined} />
              )}
            </button>
          ) : null}
          {focusedCard && !hasScene ? (
            <div key={revealed} className="career-opening__card">
              <CareerCardFace cardId={focusedCard.cardId} artId={focusedCard.artId} />
            </div>
          ) : null}
        </div>
        <footer className="career-opening__actions">
          <div className="career-opening__status" aria-live="polite">
            {focusedCard ? (
              <p key={revealed} data-held={(hasScene && hasCardSuspense(getCardFinish(focusedCard))) || undefined}>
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
          {phase === CHOOSING.value ? (
            <div className="career-opening__buttons">
              <CareerButton isMain={packsLeft === 1} onClick={() => openPacks(1)}>
                {starter ? t("career.shop.openDeck") : t("packOpening.open")}
              </CareerButton>
              {packsLeft > 1 ? (
                <CareerButton isMain onClick={() => openPacks(packsLeft)}>
                  {t("packOpening.openAll", { count: packsLeft })}
                </CareerButton>
              ) : null}
            </div>
          ) : null}
          {phase === SUMMARY.value ? (
            <div className="career-opening__buttons">
              <CareerButton isMain onClick={continueOpening}>
                {t("career.result.continue")}
              </CareerButton>
            </div>
          ) : null}
        </footer>
      </div>
      {phase === SUMMARY.value ? (
        <CareerPackCards cards={packs.slice(first, first + count).flat()} newCardIds={newCardIds} owned={owned} />
      ) : null}
      {isTearing || phase === REVEALING.value ? (
        <>
          <button type="button" className="career-opening__next" aria-label={getNextLabel()} onClick={revealNext} />
          <button type="button" className="career-window career-opening__skip" onClick={skip}>
            {isTearing ? t("packOpening.skip") : t("packOpening.revealAll")}
          </button>
        </>
      ) : null}
    </main>
  );
}

type RateParams = { phase: PackOpeningPhase; count: number };

function getPlaybackRate({ phase, count }: RateParams): number {
  if (count > 1) {
    return SEVERAL_PACKS_RATE;
  }
  if (phase === CHARGING.value) {
    return CHARGING.durationSeconds / CHARGE_SECONDS;
  }
  return phase === BURST.value ? BURST.durationSeconds / BURST_SECONDS : 1;
}
