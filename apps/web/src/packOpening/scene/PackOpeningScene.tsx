import { Suspense, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type EffectComposer as StageComposer } from "postprocessing";
import { ImageLoader, SRGBColorSpace, TextureLoader, HalfFloatType, PCFShadowMap, Vector3 } from "three";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import type { CarouselState } from "@/packOpening/carousel/createCarouselState";
import { CardFinish } from "@/design/webglCard/CardFinish";
import { getCardFinish } from "@/design/webglCard/getCardFinish";
import { getPackCardKey } from "@/packOpening/getPackCardKey";
import { findBestPull } from "@/packOpening/findBestPull";
import { findPackOpeningPhase } from "@/packOpening/findPackOpeningPhase";
import { findPackRarity } from "@aegis/shared/packOpening/findPackRarity";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";
import { PackRarity } from "@aegis/shared/packOpening/PackRarity";
import { BoosterPack } from "@/packOpening/scene/BoosterPack";
import { buildPackSheets } from "@/packOpening/scene/buildPackSheets";
import { buildPackWrapperTextures } from "@/packOpening/scene/buildPackWrapperTextures";
import { cardSuspense } from "@/packOpening/scene/cardSuspense";
import { CardGripControls } from "@/packOpening/scene/CardGripControls";
import { createCardGrip, type CardGrip } from "@/design/webglCard/createCardGrip";
import { CarouselDriver } from "@/packOpening/scene/CarouselDriver";
import { getCardRevealState } from "@/packOpening/scene/getCardRevealState";
import { getStageLayout, type StageLayout } from "@/packOpening/scene/getStageLayout";
import { getSoloPixelRatio } from "@/packOpening/scene/getSoloPixelRatio";
import { getSoloStageLayout } from "@/packOpening/scene/getSoloStageLayout";
import { loadFoilRelief } from "@/packOpening/scene/loadFoilRelief";
import { PACK_TEAR_TIMELINE } from "@/packOpening/scene/packTearTimeline";
import { PackStudioLighting } from "@/packOpening/scene/PackStudioLighting";
import { NeonGrid } from "@/packOpening/scene/NeonGrid";
import { OpeningEffects } from "@/packOpening/scene/OpeningEffects";
import { RevealedCard } from "@/packOpening/scene/RevealedCard";
import type { SoloStageArea } from "@/packOpening/scene/SoloStageArea";
import { SoloStageView } from "@/packOpening/scene/SoloStageView";
import type { StageLight } from "@/packOpening/scene/StageLight";
import { StageBackdrop } from "@/packOpening/scene/StageBackdrop";
import { stagePace } from "@/packOpening/scene/stagePace";
import { StagePaceWatch } from "@/packOpening/scene/StagePaceWatch";
import { StarterDeckBox } from "@/packOpening/scene/StarterDeckBox";
import { StageWarmUp } from "@/packOpening/scene/StageWarmUp";
import { useCardTextures } from "@/packOpening/scene/useCardTextures";

type Props = {
  playbackRate: number;
  setId: string;
  coverUrl: string;
  upcomingCoverUrl?: string;
  starterCover?: HTMLCanvasElement;
  cards: readonly PackCard[];
  upcomingCards?: readonly PackCard[];
  phase: PackOpeningPhase;
  packCount: number;
  showPacks: boolean;
  carousel: RefObject<CarouselState>;
  selectedPack: number | undefined;
  revealedCount: number;
  reducedMotion: boolean;
  foilEnabled: boolean;
  onPhaseComplete: (next: PackOpeningPhase) => void;
  onActivatePack: (index: number) => void;
  onRevealNext: () => void;
  inspectedIndex: number | undefined;
  onInspectCard: (index: number) => void;
  onClearInspection: () => void;
  solo?: SoloStageArea;
  light?: StageLight;
  isRapid?: boolean;
  onReady?: () => void;
};

interface CameraImpulse {
  strength: number;
  startedAt: number;
}

const CARD_BACK_URL = "/sleeves/digimon-standard.webp";
const DEFAULT_HIT_COLOR = "#5ff0ff";
const SOLO_LIGHT_COLOR = "#e8f1ff";
const REDUCED_MOTION_TIME_SCALE = 0.3;
const SHAKE_SECONDS = 0.55;

const SLOW_PARTICLE_SHARE = 0.5;
const STAGE_SAMPLES = 4;
const NO_CARDS: readonly PackCard[] = [];

useLoader.preload(TextureLoader, CARD_BACK_URL);
void loadFoilRelief();

type DirectorProps = {
  playbackRate: number;
  phase: PackOpeningPhase;
  phaseStartedAt: RefObject<number>;
  reducedMotion: boolean;
  onPhaseComplete: (next: PackOpeningPhase) => void;
};

function PhaseDirector({ phase, phaseStartedAt, reducedMotion, onPhaseComplete, playbackRate }: DirectorProps) {
  const clock = useThree((state) => state.clock);
  const completed = useRef(false);

  useLayoutEffect(() => {
    phaseStartedAt.current = clock.getElapsedTime();
    completed.current = false;
  }, [phase, clock, phaseStartedAt]);

  useFrame((state) => {
    const entry = findPackOpeningPhase(phase);
    if (completed.current || entry.durationSeconds === undefined || !entry.next) {
      return;
    }
    const duration = (entry.durationSeconds * (reducedMotion ? REDUCED_MOTION_TIME_SCALE : 1)) / playbackRate;
    if (state.clock.elapsedTime - (phaseStartedAt.current ?? 0) >= duration) {
      completed.current = true;
      onPhaseComplete(entry.next);
    }
  });

  return null;
}

function isCoarsePointer(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

type CameraProps = {
  playbackRate: number;
  layout: StageLayout;
  phase: PackOpeningPhase;
  phaseStartedAt: RefObject<number>;
  impulse: RefObject<CameraImpulse>;
  reducedMotion: boolean;
};

type DollyParams = {
  phase: PackOpeningPhase;
  elapsed: number;
};

function getDollyAmount({ phase, elapsed }: DollyParams): number {
  if (phase === PackOpeningPhase.CHARGING.value) {
    const charge = clampUnit(elapsed / PackOpeningPhase.CHARGING.durationSeconds);
    return charge * charge;
  }
  if (phase === PackOpeningPhase.BURST.value) {
    return 1 - clampUnit((elapsed - PACK_TEAR_TIMELINE.dropStart) / PACK_TEAR_TIMELINE.dropSeconds);
  }
  return 0;
}

function CameraRig({ playbackRate, layout, phase, phaseStartedAt, impulse, reducedMotion }: CameraProps) {
  const camera = useThree((state) => state.camera);
  const parallax = useMemo(() => !isCoarsePointer(), []);
  const pointer = useRef({ x: 0, y: 0 });
  const desired = useMemo(() => new Vector3(), []);

  useEffect(() => {
    camera.position.set(...layout.cameraPosition);
    camera.lookAt(...layout.cameraTarget);
  }, [camera, layout]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    const time = state.clock.elapsedTime;
    const motion = reducedMotion ? 0 : 1;
    const ease = Math.min(1, delta * 2.5);
    pointer.current.x += ((parallax ? state.pointer.x : 0) - pointer.current.x) * ease;
    pointer.current.y += ((parallax ? state.pointer.y : 0) - pointer.current.y) * ease;
    const dolly = getDollyAmount({ phase, elapsed: (time - (phaseStartedAt.current ?? 0)) * playbackRate }) * motion;
    const drift = Math.sin(time * 0.25) * 0.12 * motion;
    desired.set(
      layout.cameraPosition[0] + drift + pointer.current.x * 0.18,
      layout.cameraPosition[1] + pointer.current.y * 0.1 - dolly * 0.1,
      layout.cameraPosition[2] - dolly * 0.5,
    );
    camera.position.lerp(desired, Math.min(1, delta * 4));
    const shakeAge = time - impulse.current.startedAt;
    if (motion && shakeAge >= 0 && shakeAge < SHAKE_SECONDS) {
      const strength = impulse.current.strength * (1 - shakeAge / SHAKE_SECONDS) ** 2;
      camera.position.x += Math.sin(time * 83) * strength;
      camera.position.y += Math.sin(time * 67 + 1.3) * strength * 0.8;
    }
    camera.lookAt(...layout.cameraTarget);
  });

  return null;
}

type PacksProps = Pick<
  Props,
  | "playbackRate"
  | "setId"
  | "coverUrl"
  | "phase"
  | "packCount"
  | "carousel"
  | "selectedPack"
  | "reducedMotion"
  | "onActivatePack"
> & {
  isRapid: boolean;
  layout: StageLayout;
  phaseStartedAt: RefObject<number>;
  hitColor: string;
  hasGloss: boolean;
};

function PackCarousel({
  playbackRate,
  isRapid,
  setId,
  coverUrl,
  layout,
  phase,
  packCount,
  carousel,
  phaseStartedAt,
  selectedPack,
  hitColor,
  reducedMotion,
  hasGloss,
  onActivatePack,
}: PacksProps) {
  const cover = useLoader(ImageLoader, coverUrl);
  const relief = use(loadFoilRelief());
  const textures = useMemo(() => buildPackWrapperTextures({ cover, setId, relief }), [cover, setId, relief]);
  const sheets = useMemo(buildPackSheets, []);
  useEffect(
    () => () => {
      for (const texture of Object.values(textures)) {
        texture.dispose();
      }
    },
    [textures],
  );
  useEffect(
    () => () => {
      for (const sheet of Object.values(sheets)) {
        sheet.dispose();
      }
    },
    [sheets],
  );
  return (
    <>
      {Array.from({ length: packCount }, (_, index) => (
        <BoosterPack
          key={`${setId}-${index}`}
          playbackRate={playbackRate}
          isRapid={isRapid}
          index={index}
          count={packCount}
          sheets={sheets}
          textures={textures}
          layout={layout}
          carousel={carousel}
          phase={phase}
          phaseStartedAt={phaseStartedAt}
          selected={selectedPack === index}
          hitColor={hitColor}
          reducedMotion={reducedMotion}
          hasGloss={hasGloss}
          onActivate={onActivatePack}
        />
      ))}
    </>
  );
}

type CardsProps = Pick<
  Props,
  | "playbackRate"
  | "cards"
  | "upcomingCards"
  | "phase"
  | "revealedCount"
  | "reducedMotion"
  | "onRevealNext"
  | "onInspectCard"
  | "inspectedIndex"
  | "foilEnabled"
  | "solo"
  | "light"
  | "starterCover"
> & {
  isRapid: boolean;
  layout: StageLayout;
  phaseStartedAt: RefObject<number>;
  grip: CardGrip;
};

function CardSpread({
  playbackRate,
  isRapid,
  cards,
  upcomingCards = NO_CARDS,
  phase,
  revealedCount,
  layout,
  phaseStartedAt,
  reducedMotion,
  onRevealNext,
  onInspectCard,
  inspectedIndex,
  foilEnabled,
  solo,
  light,
  starterCover,
  grip,
}: CardsProps) {
  const back = useLoader(TextureLoader, CARD_BACK_URL);
  const hasPointer = useMemo(() => !isCoarsePointer(), []);
  back.colorSpace = SRGBColorSpace;
  const fronts = useCardTextures({ cards, upcomingCards });

  function getSoloGlowColor(index: number): string | undefined {
    return phase === PackOpeningPhase.REVEALING.value && index === revealedCount - 1 ? light?.color : undefined;
  }

  return (
    <>
      {cards.map((card, index) => (
        <RevealedCard
          key={solo ? index : `${getPackCardKey(card)}-${index}`}
          index={index}
          playbackRate={playbackRate}
          isRapid={isRapid}
          inspected={inspectedIndex === index}
          dimmed={inspectedIndex !== undefined && inspectedIndex !== index}
          cardCount={cards.length}
          revealState={getCardRevealState({ index, revealedCount, phase })}
          nextToReveal={index === revealedCount}
          front={fronts.get(getPackCardKey(card))}
          back={back}
          finish={getCardFinish(card)}
          isSolo={solo !== undefined}
          glowColor={solo ? getSoloGlowColor(index) : getGlowColor(card)}
          spawnPosition={layout.chargePosition}
          packScale={starterCover ? layout.packScale * 0.9 : layout.packScale}
          fanReach={layout.fanReach}
          stackPosition={layout.stackPosition}
          focusPosition={layout.focusPosition}
          focusScale={layout.focusScale}
          inspectPosition={layout.inspectPosition}
          inspectScale={layout.inspectScale}
          slotPosition={layout.cardSlots[index] ?? layout.stackPosition}
          slotScale={layout.cardScale}
          phaseStartedAt={phaseStartedAt}
          reducedMotion={reducedMotion}
          tiltWithPointer={hasPointer && !solo}
          foilEnabled={foilEnabled}
          grip={grip}
          onActivate={() => {
            if (inspectedIndex !== undefined && inspectedIndex !== index) {
              return;
            }
            if (
              phase === PackOpeningPhase.SUMMARY.value ||
              (phase === PackOpeningPhase.REVEALING.value && index < revealedCount)
            ) {
              onInspectCard(index);
              return;
            }
            onRevealNext();
          }}
        />
      ))}
    </>
  );
}

function getGlowColor(card: PackCard | undefined): string | undefined {
  return card?.artId ? PackRarity.SECRET_RARE.glowColor : findPackRarity(card?.rarity)?.glowColor;
}

function getHitColor(cards: readonly PackCard[]): string {
  const bestCard = findBestPull(cards);
  if (bestCard?.artId) {
    return PackRarity.SECRET_RARE.glowColor;
  }
  const best = findPackRarity(bestCard?.rarity);
  if (!best?.glowColor || best.value === PackRarity.RARE.value) {
    return DEFAULT_HIT_COLOR;
  }
  return best.glowColor;
}

type GlowParams = {
  cards: readonly PackCard[];
  phase: PackOpeningPhase;
  revealedCount: number;
};

function getFocusedGlow({ cards, phase, revealedCount }: GlowParams): string | undefined {
  if (phase !== PackOpeningPhase.REVEALING.value) {
    return undefined;
  }
  return getGlowColor(cards[revealedCount - 1]);
}

const AUTOMATIC_DRAW = 0;
const MANUAL_DRAW = 1;

function ignoreFrame() {
  return undefined;
}

function ignoreReady() {
  return undefined;
}

type StageProps = Props & {
  grip: CardGrip;
};

function StageContents(props: StageProps) {
  const { cards, phase, carousel, packCount, revealedCount, reducedMotion, onPhaseComplete, solo, light } = props;
  const phaseStartedAt = useRef(0);
  const composer = useRef<StageComposer>(null);
  const [isCompiled, setIsCompiled] = useState(false);
  const impulse = useRef<CameraImpulse>({ strength: 0, startedAt: -10 });
  const clock = useThree((state) => state.clock);
  const size = useThree((state) => state.size);
  const aspect = solo ? solo.width / solo.height : size.width / Math.max(1, size.height);
  const cardCount = Math.max(cards.length, 12);
  const isSolo = solo !== undefined;
  const layout = useMemo(
    () => (isSolo ? getSoloStageLayout({ aspect, cardCount }) : getStageLayout({ aspect, cardCount })),
    [aspect, cardCount, isSolo],
  );
  const isRevealing = phase === PackOpeningPhase.REVEALING.value;
  const soloGlow = isRevealing ? light?.color : undefined;
  const focusedGlow = isSolo ? soloGlow : getFocusedGlow({ cards, phase, revealedCount });
  const energyColor = isSolo ? SOLO_LIGHT_COLOR : DEFAULT_HIT_COLOR;
  const hitColor = isSolo ? (light?.color ?? SOLO_LIGHT_COLOR) : getHitColor(cards);
  const prismaticHit = isSolo
    ? Boolean(light?.isPrismatic)
    : getCardFinish(findBestPull(cards)).value === CardFinish.PRISMATIC.value;
  const charged = phase === PackOpeningPhase.CHARGING.value || phase === PackOpeningPhase.BURST.value;
  const energy = charged || focusedGlow ? 1 : 0;
  const isRapid = props.isRapid ?? props.playbackRate > 1;
  const cameraRate = isSolo ? props.playbackRate : 1;
  const isStarterPreview = Boolean(props.starterCover) && phase === PackOpeningPhase.CHOOSING.value;
  const isMoving = charged || phase === PackOpeningPhase.REVEALING.value || isStarterPreview;
  const isSlow = stagePace.useIsSlow() && isSolo;
  const hasGloss = !isSolo || props.foilEnabled;

  useFrame(ignoreFrame, isSolo ? MANUAL_DRAW : AUTOMATIC_DRAW);

  useEffect(() => {
    if (phase === PackOpeningPhase.BURST.value) {
      impulse.current = { strength: 0.1, startedAt: clock.elapsedTime + PACK_TEAR_TIMELINE.tearSeconds / cameraRate };
    }
  }, [phase, clock, cameraRate]);

  useEffect(() => {
    if (focusedGlow) {
      const delay = isSolo ? cardSuspense.holdSeconds : 0.35;
      impulse.current = { strength: 0.08, startedAt: clock.elapsedTime + delay };
    }
  }, [focusedGlow, revealedCount, clock, isSolo]);

  useEffect(() => {
    if (props.upcomingCoverUrl) {
      useLoader.preload(ImageLoader, props.upcomingCoverUrl);
    }
  }, [props.upcomingCoverUrl]);

  function renderPackage() {
    if (!props.showPacks) {
      return null;
    }
    if (props.starterCover) {
      return (
        <StarterDeckBox
          cover={props.starterCover}
          layout={layout}
          phase={phase}
          phaseStartedAt={phaseStartedAt}
          playbackRate={props.playbackRate}
          hasGloss={hasGloss}
        />
      );
    }
    return (
      <PackCarousel
        {...props}
        isRapid={isRapid}
        layout={layout}
        phaseStartedAt={phaseStartedAt}
        hitColor={hitColor}
        hasGloss={hasGloss}
      />
    );
  }
  const packs = renderPackage();
  const spread =
    cards.length > 0 ? (
      <CardSpread {...props} isRapid={isRapid} layout={layout} phaseStartedAt={phaseStartedAt} />
    ) : null;

  return (
    <>
      {isStarterPreview ? null : (
        <>
          <color attach="background" args={["#060a17"]} />
          <StageBackdrop hasHorizon={!solo} />
        </>
      )}
      <fog attach="fog" args={["#060a17", 9, 26]} />
      <PackStudioLighting reducedMotion={reducedMotion} hasFloor={!solo} />
      <CameraRig
        playbackRate={cameraRate}
        layout={layout}
        phase={phase}
        phaseStartedAt={phaseStartedAt}
        impulse={impulse}
        reducedMotion={reducedMotion}
      />
      <CarouselDriver carousel={carousel} count={packCount} />
      <CardGripControls
        grip={props.grip}
        inspectedIndex={props.inspectedIndex}
        inspectDepth={layout.inspectPosition[2]}
        inspectScale={layout.inspectScale}
      />
      <PhaseDirector
        playbackRate={props.playbackRate}
        phase={phase}
        phaseStartedAt={phaseStartedAt}
        reducedMotion={reducedMotion}
        onPhaseComplete={onPhaseComplete}
      />
      {solo ? null : <NeonGrid energy={energy} reducedMotion={reducedMotion} />}
      {solo ? (
        <Suspense fallback={null}>
          {packs}
          {spread}
          <SoloStageView area={solo} isActive={isMoving} />
          <StageWarmUp
            composer={composer}
            isCompiled={isCompiled}
            onCompiled={() => setIsCompiled(true)}
            onReady={props.onReady ?? ignoreReady}
          />
          <StagePaceWatch isMoving={isMoving} />
        </Suspense>
      ) : (
        <>
          <Suspense fallback={null}>{packs}</Suspense>
          <Suspense fallback={null}>{spread}</Suspense>
        </>
      )}
      <OpeningEffects
        playbackRate={props.playbackRate}
        phase={phase}
        phaseStartedAt={phaseStartedAt}
        chargePosition={layout.chargePosition}
        packScale={layout.packScale}
        special={isSolo ? light !== undefined : hitColor !== DEFAULT_HIT_COLOR}
        energyColor={energyColor}
        hitColor={hitColor}
        prismatic={prismaticHit}
        reducedMotion={reducedMotion}
        particleShare={isSlow ? SLOW_PARTICLE_SHARE : 1}
      />
      <EffectComposer
        ref={composer}
        enabled={!isSolo || isCompiled}
        frameBufferType={HalfFloatType}
        multisampling={isSolo ? 0 : STAGE_SAMPLES}
      >
        {hasGloss ? (
          <Bloom mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.2} intensity={0.45} radius={0.7} />
        ) : null}
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette offset={0.25} darkness={0.3} />
      </EffectComposer>
    </>
  );
}

export function PackOpeningScene(props: Props) {
  const { phase, onRevealNext, inspectedIndex, onClearInspection, solo } = props;
  const grip = useMemo(createCardGrip, []);
  const isTouch = useMemo(isCoarsePointer, []);
  const isSlow = stagePace.useIsSlow();
  const soloRatio = solo
    ? getSoloPixelRatio({
        width: solo.stageWidth,
        height: solo.stageHeight,
        deviceRatio: window.devicePixelRatio,
        isTouch,
        isSlow,
      })
    : undefined;
  return (
    <Canvas
      className="pack-opening__canvas"
      frameloop={solo ? "demand" : "always"}
      shadows={{ type: PCFShadowMap }}
      dpr={soloRatio ?? [1, 2]}
      gl={{ antialias: false, alpha: Boolean(props.starterCover) }}
      camera={{ fov: 40, near: 0.1, far: 60, position: [0, 2.1, 9] }}
      onPointerMissed={() => {
        if (grip.dragged) {
          grip.dragged = false;
          return;
        }
        if (inspectedIndex !== undefined) {
          onClearInspection();
          return;
        }
        if (phase === PackOpeningPhase.REVEALING.value) {
          onRevealNext();
        }
      }}
    >
      <StageContents {...props} grip={grip} />
    </Canvas>
  );
}
