import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Color, Group, Mesh, Vector3, type Texture } from "three";
import { CardFinish, type CardFinishEntry } from "@/design/webglCard/CardFinish";
import { buildCardAuraMaterial } from "@/design/webglCard/buildCardAuraMaterial";
import { buildCardFaceMaterial } from "@/design/webglCard/buildCardFaceMaterial";
import { CARD_DIMENSIONS } from "@/design/webglCard/cardDimensions";
import { buildCardFlashMaterial } from "@/packOpening/scene/buildCardFlashMaterial";
import { cardSuspense } from "@/packOpening/scene/cardSuspense";
import { CardRevealState } from "@/packOpening/scene/CardRevealState";
import type { CardGrip } from "@/design/webglCard/createCardGrip";
import { dragCardGrip } from "@/design/webglCard/dragCardGrip";
import { getCardAuraRayStrength } from "@/design/webglCard/getCardAuraRayStrength";
import { getCardFlashLevel } from "@/packOpening/scene/getCardFlashLevel";
import { hasCardSuspense } from "@/packOpening/scene/hasCardSuspense";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";
import { PACK_TEAR_TIMELINE } from "@/packOpening/scene/packTearTimeline";

type Vector = [number, number, number];

type Props = {
  playbackRate: number;
  isRapid: boolean;
  index: number;
  inspected: boolean;
  dimmed: boolean;
  cardCount: number;
  revealState: CardRevealState;
  nextToReveal: boolean;
  front: Texture | undefined;
  back: Texture | undefined;
  finish: CardFinishEntry;
  glowColor: string | undefined;
  isSolo: boolean;
  spawnPosition: Vector;
  packScale: number;
  fanReach: number;
  stackPosition: Vector;
  focusPosition: Vector;
  focusScale: number;
  inspectPosition: Vector;
  inspectScale: number;
  slotPosition: Vector;
  slotScale: number;
  phaseStartedAt: RefObject<number>;
  reducedMotion: boolean;
  tiltWithPointer: boolean;
  foilEnabled: boolean;
  grip: CardGrip;
  onActivate: () => void;
};

const STACK_TILT = -1.42;
const STACK_CARD_THICKNESS = 0.01;
const STACK_SCALE = 0.85;
const FULL_TURN = Math.PI * 2;
const AURA_SIZE = 6;
const FLASH_SCALE = 1.12;
const HELD_SCALE = 0.94;
const LANDED_SCALE = 1.08;
const LANDED_SECONDS = 0.24;
const HELD_SHAKE = 0.03;
const REVEAL_SWEEP_SECONDS = 1.1;
const BURST_SECONDS = 1;
const FAN_ANGLE = 0.95;
const PACKED_WIDTH = 0.9;
const PACKED_CENTER = -0.2;
const PACKED_THICKNESS = 0.005;
const RISE_HEIGHT = 1.05;
const FAN_HEIGHT = 0.3;
const FACE_UPLOAD_INTERVAL_SECONDS = 0.07;
const RAPID_VANISH_START = 1.7;
const RAPID_VANISH_SECONDS = 0.4;
const INERTIA_DECAY = 3.5;
const FOUNTAIN_RENDER_ORDER = 1000;

function ignoreRaycast() {
  return undefined;
}

function wrapAngle(angle: number): number {
  return angle - FULL_TURN * Math.round(angle / FULL_TURN);
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(progress: number): number {
  return 1 - (1 - progress) ** 3;
}

function easeInOut(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}

function setTexture(material: ReturnType<typeof buildCardFaceMaterial>, texture: Texture | undefined) {
  material.uniforms.uMap!.value = texture ?? null;
  material.uniforms.uHasMap!.value = texture ? 1 : 0;
  material.uniforms.uBaseColor!.value.set(texture ? "#ffffff" : "#16324d");
}

export function RevealedCard({
  playbackRate,
  isRapid,
  index,
  inspected,
  dimmed,
  cardCount,
  revealState,
  nextToReveal,
  front,
  back,
  finish,
  glowColor,
  isSolo,
  spawnPosition,
  packScale,
  fanReach,
  stackPosition,
  focusPosition,
  focusScale,
  inspectPosition,
  inspectScale,
  slotPosition,
  slotScale,
  phaseStartedAt,
  reducedMotion,
  tiltWithPointer,
  foilEnabled,
  grip,
  onActivate,
}: Props) {
  const root = useRef<Group>(null);
  const frontFace = useRef<Mesh>(null);
  const backFace = useRef<Mesh>(null);
  const aura = useRef<Mesh>(null);
  const flash = useRef<Mesh>(null);
  const revealedAt = useRef<number | undefined>(undefined);
  const focusedAt = useRef<number | undefined>(undefined);
  const target = useMemo(() => new Vector3(), []);
  const foiled = finish.value !== CardFinish.NONE.value;
  const frontMaterial = useMemo(
    () => buildCardFaceMaterial({ finishShaderIndex: CardFinish.NONE.shaderIndex, glowColor: undefined }),
    [],
  );
  const backMaterial = useMemo(
    () => buildCardFaceMaterial({ finishShaderIndex: CardFinish.NONE.shaderIndex, glowColor: undefined }),
    [],
  );
  const auraMaterial = useMemo(
    () =>
      buildCardAuraMaterial({
        glowColor,
        prismatic: finish.value === CardFinish.PRISMATIC.value,
        size: AURA_SIZE,
        transparentCanvas: false,
      }),
    [finish, glowColor],
  );
  const flashMaterial = useMemo(() => buildCardFlashMaterial({ scale: FLASH_SCALE }), []);
  const hasSuspense = isSolo && !reducedMotion && hasCardSuspense(finish);
  const restTurn = foiled && !isSolo ? -FULL_TURN : 0;
  const rayStrength = getCardAuraRayStrength(finish);
  const isLit = isSolo && glowColor !== undefined;

  useEffect(() => () => backMaterial.dispose(), [backMaterial]);
  useEffect(() => () => frontMaterial.dispose(), [frontMaterial]);
  useEffect(() => () => auraMaterial.dispose(), [auraMaterial]);
  useEffect(() => () => flashMaterial.dispose(), [flashMaterial]);
  useEffect(() => setTexture(frontMaterial, front), [front, frontMaterial]);
  useEffect(() => {
    frontMaterial.uniforms.uFinish!.value = foilEnabled ? finish.shaderIndex : CardFinish.NONE.shaderIndex;
    frontMaterial.uniforms.uGlowColor!.value = new Color(glowColor ?? "#ffffff");
  }, [finish, foilEnabled, glowColor, frontMaterial]);
  useEffect(() => setTexture(backMaterial, back), [back, backMaterial]);

  useEffect(() => {
    if (revealState === CardRevealState.FOCUS.value) {
      revealedAt.current = undefined;
      focusedAt.current = undefined;
    }
  }, [revealState]);

  useFrame((state, rawDelta) => {
    const group = root.current;
    if (!group) {
      return;
    }
    const delta = Math.min(rawDelta, 1 / 20);
    const time = state.clock.elapsedTime;
    const motion = reducedMotion ? 0 : 1;
    const ease = Math.min(1, delta * 7);
    const pointerTilt = tiltWithPointer && motion > 0;
    let scale = slotScale;
    let rotationX = 0;
    let rotationY = restTurn;
    let rotationZ = 0;
    let haloLevel = 0;
    let rayLevel = 0;
    let flashLevel = 0;
    let snap = false;
    let faceReady = true;
    group.visible = true;

    if (revealState === CardRevealState.HIDDEN.value) {
      target.set(...spawnPosition);
      scale = 0.01;
      group.visible = false;
      snap = true;
    } else if (revealState === CardRevealState.FOUNTAIN.value) {
      const elapsed = (time - (phaseStartedAt.current ?? 0)) * playbackRate;
      const { riseStart, riseSeconds, fanStart, fanSeconds } = PACK_TEAR_TIMELINE;
      const rise = motion ? easeOutCubic(clampUnit((elapsed - riseStart) / riseSeconds)) : 1;
      const fan = motion ? easeInOut(clampUnit((elapsed - fanStart) / fanSeconds)) : 1;
      const share = cardCount > 1 ? index / (cardCount - 1) - 0.5 : 0;
      const angle = share * FAN_ANGLE * fan;
      const radius = fanReach / Math.sin(FAN_ANGLE / 2);
      const openedScale = packScale * PACK_SHAPE.openScale;
      const packedHeight = spawnPosition[1] + PACKED_CENTER * openedScale + rise * RISE_HEIGHT * openedScale;
      const fanHeight = spawnPosition[1] + FAN_HEIGHT * packScale + (Math.cos(angle) - 1) * radius;
      target.set(
        spawnPosition[0] + Math.sin(angle) * radius,
        packedHeight + (fanHeight - packedHeight) * fan,
        spawnPosition[2] + (index - cardCount / 2) * PACKED_THICKNESS * (1 + fan * 3),
      );
      group.visible = rise > 0;
      faceReady = elapsed - riseStart * motion > (index + 1) * FACE_UPLOAD_INTERVAL_SECONDS;
      group.rotation.set(-0.08 * rise * (1 - fan), Math.PI, angle);
      const vanish = isRapid ? 1 - clampUnit((elapsed - RAPID_VANISH_START) / RAPID_VANISH_SECONDS) : 1;
      scale = (PACKED_WIDTH * openedScale * (1 - fan) + slotScale * 1.15 * fan) * vanish;
      group.scale.setScalar(scale);
      snap = true;
    } else if (revealState === CardRevealState.STACK.value) {
      target.set(
        stackPosition[0] + Math.sin(index * 12.9) * 0.012,
        stackPosition[1] + (cardCount - index) * STACK_CARD_THICKNESS,
        stackPosition[2] + Math.cos(index * 7.3) * 0.01,
      );
      rotationX = STACK_TILT;
      rotationY = Math.PI;
      rotationZ = Math.sin(index * 4.7) * 0.035;
      scale = slotScale * STACK_SCALE;
      group.rotation.y = rotationY + wrapAngle(group.rotation.y - rotationY);
      haloLevel = nextToReveal && foiled ? 0.35 + Math.sin(time * 3.2) * 0.2 : 0;
    } else if (revealState === CardRevealState.FOCUS.value) {
      target.set(focusPosition[0], focusPosition[1] + Math.sin(time * 1.6) * 0.04 * motion, focusPosition[2]);
      rotationY = restTurn + (pointerTilt ? state.pointer.x * 0.32 : Math.sin(time * 1.1) * 0.06 * motion);
      rotationX = pointerTilt ? -state.pointer.y * 0.22 : 0;
      scale = focusScale;
      if (hasSuspense) {
        focusedAt.current ??= time;
        const age = time - focusedAt.current;
        flashLevel = getCardFlashLevel(age);
        const held = clampUnit(age / cardSuspense.holdSeconds);
        haloLevel = isLit ? held : 0;
        if (held < 1) {
          rotationY = Math.PI;
          rotationZ = isLit ? Math.sin(time * 52) * HELD_SHAKE * held ** 2 : 0;
          scale = focusScale * HELD_SCALE;
        } else if (isLit && age < cardSuspense.holdSeconds + LANDED_SECONDS) {
          scale = focusScale * LANDED_SCALE;
        }
      } else {
        haloLevel = foiled ? 0.6 : 0;
      }
      rayLevel = hasSuspense && rotationY === Math.PI ? 0 : rayStrength;
      if (foiled && revealedAt.current === undefined && Math.abs(group.rotation.y - restTurn) < 0.5) {
        revealedAt.current = time;
      }
    } else {
      target.set(...slotPosition);
      haloLevel = foiled ? 0.3 + finish.shaderIndex * 0.06 : 0;
    }

    if (inspected) {
      if (grip.pointerId === undefined) {
        const decay = Math.exp(-delta * INERTIA_DECAY);
        grip.yaw += grip.yawVelocity * delta * motion;
        grip.pitch = Math.max(-1.2, Math.min(1.2, grip.pitch + grip.pitchVelocity * delta * motion));
        grip.yawVelocity *= decay;
        grip.pitchVelocity *= decay;
      }
      const hover = pointerTilt && grip.pointerId === undefined;
      target.set(inspectPosition[0] + grip.panX, inspectPosition[1] + grip.panY, inspectPosition[2]);
      scale = inspectScale * grip.zoom;
      rotationX = grip.pitch + (hover ? -state.pointer.y * 0.18 : 0);
      rotationY = restTurn + grip.yaw + (hover ? state.pointer.x * 0.25 : 0);
      haloLevel = foiled ? 0.45 : 0;
      rayLevel = rayStrength * 0.4;
      snap = false;
    }
    if (dimmed) {
      group.visible = false;
    }
    const fountain = revealState === CardRevealState.FOUNTAIN.value;
    const renderOrder = fountain ? FOUNTAIN_RENDER_ORDER - group.position.distanceTo(state.camera.position) : 0;
    frontMaterial.depthWrite = !fountain;
    backMaterial.depthWrite = !fountain;
    if (frontFace.current) {
      frontFace.current.renderOrder = renderOrder;
      frontFace.current.visible = faceReady;
    }
    if (backFace.current) {
      backFace.current.renderOrder = renderOrder;
    }
    if (snap) {
      group.position.copy(target);
    } else {
      group.position.lerp(target, ease);
      group.rotation.x += (rotationX - group.rotation.x) * ease;
      const turnRate = inspected ? 14 : foiled ? 4 : 6;
      group.rotation.y += (rotationY - group.rotation.y) * Math.min(1, delta * turnRate);
      group.rotation.z += (rotationZ - group.rotation.z) * ease;
    }
    group.scale.setScalar(group.scale.x + (scale - group.scale.x) * ease);

    const faceUniforms = frontMaterial.uniforms;
    faceUniforms.uTime!.value = reducedMotion ? 2 : time;
    if (pointerTilt) {
      faceUniforms.uPointer!.value.set(state.pointer.x, state.pointer.y);
    } else {
      faceUniforms.uPointer!.value.set(0, 0);
    }
    const startedAt = revealedAt.current;
    const revealAge = startedAt === undefined ? -1 : time - startedAt;
    faceUniforms.uReveal!.value = revealAge < 0 || motion === 0 ? -1 : revealAge / REVEAL_SWEEP_SECONDS;

    flashMaterial.uniforms.uLevel!.value = flashLevel;
    if (flash.current) {
      flash.current.visible = flashLevel > 0;
    }
    if (aura.current) {
      aura.current.visible = !isSolo || isLit;
    }
    const auraUniforms = auraMaterial.uniforms;
    auraUniforms.uTime!.value = reducedMotion ? 0 : time;
    auraUniforms.uHalo!.value += (haloLevel - auraUniforms.uHalo!.value) * ease;
    auraUniforms.uRays!.value += (rayLevel - auraUniforms.uRays!.value) * Math.min(1, delta * 3);
    auraUniforms.uBurst!.value = revealAge < 0 || motion === 0 ? -1 : revealAge / BURST_SECONDS;
  });

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (inspected && grip.dragged) {
      grip.dragged = false;
      return;
    }
    onActivate();
  }

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    if (!inspected) {
      return;
    }
    event.stopPropagation();
    if (grip.pointerId !== undefined || grip.pinching) {
      return;
    }
    (event.target as Element).setPointerCapture(event.pointerId);
    Object.assign(grip, {
      pointerId: event.pointerId,
      lastX: event.nativeEvent.clientX,
      lastY: event.nativeEvent.clientY,
      lastTime: event.nativeEvent.timeStamp,
      travel: 0,
      dragged: false,
      yawVelocity: 0,
      pitchVelocity: 0,
    });
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    if (!inspected || grip.pointerId !== event.pointerId) {
      return;
    }
    dragCardGrip({
      grip,
      x: event.nativeEvent.clientX,
      y: event.nativeEvent.clientY,
      time: event.nativeEvent.timeStamp,
    });
  }

  function handlePointerUp(event: ThreeEvent<PointerEvent>) {
    if (grip.pointerId !== event.pointerId) {
      return;
    }
    (event.target as Element).releasePointerCapture(event.pointerId);
    grip.pointerId = undefined;
  }

  const interactive = !dimmed && revealState !== CardRevealState.HIDDEN.value;
  const raycast = interactive ? Mesh.prototype.raycast : ignoreRaycast;

  return (
    <group
      ref={root}
      position={spawnPosition}
      scale={0.01}
      rotation-y={Math.PI}
      visible={false}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {isSolo ? (
        <mesh ref={flash} visible={false} material={flashMaterial} raycast={ignoreRaycast}>
          <planeGeometry args={[CARD_DIMENSIONS.width * FLASH_SCALE, CARD_DIMENSIONS.height * FLASH_SCALE]} />
        </mesh>
      ) : null}
      {foiled ? (
        <mesh ref={aura} position-z={-0.03} material={auraMaterial} raycast={ignoreRaycast}>
          <planeGeometry args={[AURA_SIZE, AURA_SIZE]} />
        </mesh>
      ) : null}
      <mesh ref={frontFace} position-z={0.002} material={frontMaterial} raycast={raycast}>
        <planeGeometry args={[CARD_DIMENSIONS.width, CARD_DIMENSIONS.height]} />
      </mesh>
      <mesh ref={backFace} position-z={-0.002} rotation-y={Math.PI} material={backMaterial} raycast={raycast}>
        <planeGeometry args={[CARD_DIMENSIONS.width, CARD_DIMENSIONS.height]} />
      </mesh>
    </group>
  );
}
