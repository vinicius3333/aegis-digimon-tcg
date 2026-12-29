import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  Color,
  CustomBlending,
  DoubleSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  Vector3,
} from "three";
import type { CarouselState } from "@/packOpening/carousel/createCarouselState";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";
import type { PackSheets } from "@/packOpening/scene/buildPackSheets";
import type { PackWrapperTextures } from "@/packOpening/scene/buildPackWrapperTextures";
import { getCarouselSlot } from "@/packOpening/scene/getCarouselSlot";
import { getPackTearProgress } from "@/packOpening/scene/getPackTearProgress";
import type { StageLayout } from "@/packOpening/scene/getStageLayout";
import { openPackBody } from "@/packOpening/scene/openPackBody";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";
import { PACK_TEAR_TIMELINE } from "@/packOpening/scene/packTearTimeline";
import { peelPackStrip } from "@/packOpening/scene/peelPackStrip";

type Props = {
  playbackRate: number;
  isRapid: boolean;
  index: number;
  count: number;
  sheets: PackSheets;
  textures: PackWrapperTextures;
  layout: StageLayout;
  carousel: RefObject<CarouselState>;
  phase: PackOpeningPhase;
  phaseStartedAt: RefObject<number>;
  selected: boolean;
  hitColor: string;
  reducedMotion: boolean;
  hasGloss: boolean;
  onActivate: (index: number) => void;
};

const SIDE_SCALE = 0.78;
const TURN_SHARE = 0.55;
const LIGHT_WIDTH = PACK_SHAPE.width * 1.2;
const LIGHT_HEIGHT = 1.5;
const LIGHT_DEPTH_BELOW_TEAR = 0.12;
const STRIP_GRAVITY = 3.4;
const REDUCED_MOTION_FADE_SECONDS = 0.3;

const LIGHT_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LIGHT_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uFront;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float along = (vUv.x - 0.5) * 1.2 + 0.5;
    float torn = smoothstep(uFront + 0.02, uFront - 0.16, along);
    float ends = smoothstep(0.0, 0.16, along) * smoothstep(1.0, 0.84, along);
    float rays = 0.5 + 0.5 * sin(along * 34.0 + sin(uTime * 1.7) * 2.0) * sin(along * 15.0 - uTime * 1.3);
    float source = exp(-abs(vUv.y - 0.08) * 13.0) * 1.5;
    float beam = exp(-vUv.y * 3.4) * (0.25 + rays * 0.6);
    float top = smoothstep(1.0, 0.55, vUv.y) * smoothstep(0.0, 0.07, vUv.y);
    vec3 color = mix(uColor, vec3(1.0), clamp(source * 0.45, 0.0, 0.75));
    gl_FragColor = vec4(color * (source + beam) * torn * ends * top * uIntensity, 1.0);
  }
`;

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutBack(progress: number): number {
  const overshoot = 1.70158;
  const shifted = progress - 1;
  return 1 + (overshoot + 1) * shifted ** 3 + overshoot * shifted ** 2;
}

function easeInOutCubic(progress: number): number {
  if (progress < 0.5) {
    return 4 * progress ** 3;
  }
  return 1 - (-2 * progress + 2) ** 3 / 2;
}

type FoilParams = { textures: PackWrapperTextures; hasGloss: boolean };

function buildFoilMaterial({ textures: { art, relief }, hasGloss }: FoilParams): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    blending: CustomBlending,
    map: art,
    emissive: "#ffffff",
    emissiveMap: art,
    emissiveIntensity: 0.18,
    metalness: 0.28,
    roughness: 0.36,
    clearcoat: hasGloss ? 0.8 : 0,
    clearcoatRoughness: 0.16,
    bumpMap: relief,
    bumpScale: 1.4,
    iridescence: hasGloss ? 0.25 : 0,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [140, 420],
  });
}

function buildLiningMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    blending: CustomBlending,
    color: "#c9d1de",
    metalness: 0.9,
    roughness: 0.32,
    side: BackSide,
  });
}

function buildLightMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: LIGHT_VERTEX_SHADER,
    fragmentShader: LIGHT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uFront: { value: 0 },
      uColor: { value: new Color() },
    },
  });
}

type OpacityParams = {
  material: MeshStandardMaterial;
  opacity: number;
};

function setOpacity({ material, opacity }: OpacityParams) {
  const fading = opacity < 0.999;
  material.opacity = opacity;
  material.transparent = fading;
  material.depthWrite = !fading;
}

function cloneSheets(sheets: PackSheets): PackSheets {
  return {
    stripFront: sheets.stripFront.clone(),
    stripBack: sheets.stripBack.clone(),
    bodyFront: sheets.bodyFront.clone(),
    bodyBack: sheets.bodyBack.clone(),
  };
}

export function BoosterPack({
  playbackRate,
  isRapid,
  index,
  count,
  sheets,
  textures,
  layout,
  carousel,
  phase,
  phaseStartedAt,
  selected,
  hitColor,
  reducedMotion,
  hasGloss,
  onActivate,
}: Props) {
  const root = useRef<Group>(null);
  const strip = useRef<Group>(null);
  const body = useRef<Group>(null);
  const light = useRef<Mesh>(null);
  const target = useMemo(() => new Vector3(), []);
  const chargePosition = useMemo(() => new Vector3(...layout.chargePosition), [layout.chargePosition]);
  const hit = useMemo(() => new Color(hitColor), [hitColor]);
  const foil = useMemo(() => buildFoilMaterial({ textures, hasGloss }), [textures, hasGloss]);
  const lining = useMemo(buildLiningMaterial, []);
  const lightMaterial = useMemo(buildLightMaterial, []);
  const torn = useMemo(() => (selected ? { sheets: cloneSheets(sheets), progress: 0 } : undefined), [selected, sheets]);
  const shown = torn?.sheets ?? sheets;

  useEffect(() => () => foil.dispose(), [foil]);
  useEffect(
    () => () => {
      lining.dispose();
      lightMaterial.dispose();
    },
    [lining, lightMaterial],
  );
  useEffect(
    () => () => {
      if (torn) {
        for (const geometry of Object.values(torn.sheets)) {
          geometry.dispose();
        }
      }
    },
    [torn],
  );

  useFrame((state, rawDelta) => {
    const group = root.current;
    if (!group || !strip.current || !body.current) {
      return;
    }
    const delta = Math.min(rawDelta, 1 / 20);
    const time = state.clock.elapsedTime;
    const elapsed = (time - (phaseStartedAt.current ?? 0)) * playbackRate;
    const motion = reducedMotion ? 0 : 1;
    const ease = Math.min(1, delta * 6);
    const slot = getCarouselSlot({ index, count, angle: carousel.current.angle, layout: layout.carousel });
    const front = slot.frontness ** 6;
    let scale = layout.packScale * SIDE_SCALE * (1 - front) + layout.restScale * front;
    let opacity = 1;
    let stripOpacity = 1;
    let snap = true;
    let rotationZ = 0;
    let rotationX = 0;
    let swell = 0;
    let tear = 0;
    let stripFlight = 0;
    let bodyDrop = 0;
    let lightLevel = 0;

    if (phase === PackOpeningPhase.INTRO.value) {
      const rise = clampUnit((elapsed - index * 0.08) / 0.8);
      target.set(slot.x, slot.y + (easeOutBack(rise) - 1) * 3.6, slot.z);
      group.rotation.y = slot.rotationY;
    } else if (phase === PackOpeningPhase.CHOOSING.value) {
      target.set(slot.x, slot.y + front * (0.18 + Math.sin(time * 1.5) * 0.05 * motion), slot.z + front * 0.25);
      group.rotation.y = slot.rotationY + front * Math.sin(time * 0.9) * 0.22 * motion;
      rotationX = front * Math.sin(time * 0.7 + 1) * 0.06 * motion;
    } else if (selected && phase === PackOpeningPhase.CHARGING.value) {
      const charge = clampUnit(elapsed / PackOpeningPhase.CHARGING.durationSeconds);
      const turn = isRapid ? 0 : easeInOutCubic(clampUnit(charge / TURN_SHARE));
      const tension = isRapid ? clampUnit((charge - 0.4) / 0.6) : clampUnit((charge - TURN_SHARE) / (1 - TURN_SHARE));
      if (isRapid) {
        target.copy(chargePosition);
        target.y += (1 - easeOutBack(clampUnit(charge / 0.4))) * 2.2;
      } else {
        target.set(slot.x, slot.y, slot.z).lerp(chargePosition, easeInOutCubic(clampUnit(charge / 0.4)));
      }
      target.y += Math.sin(turn * Math.PI) * 0.22;
      group.rotation.y = turn * Math.PI * 2 * motion;
      rotationX = -Math.sin(turn * Math.PI) * 0.2 * motion;
      const shake = tension ** 2.5 * motion;
      target.x += (Math.sin(time * 71) * 0.014 + Math.sin(time * 113) * 0.008) * shake;
      rotationZ = Math.sin(time * 47) * 0.022 * shake;
      swell = (tension * 0.55 + Math.sin(time * 14) * 0.12 * tension) * motion;
      scale = layout.packScale * (1 + (PACK_SHAPE.openScale - 1) * clampUnit(charge / 0.4));
    } else if (selected && phase === PackOpeningPhase.BURST.value) {
      const { tearSeconds, dropStart, dropSeconds } = PACK_TEAR_TIMELINE;
      tear = getPackTearProgress(elapsed) * motion;
      const drop = clampUnit((elapsed - dropStart) / dropSeconds);
      target.copy(chargePosition);
      target.x -= Math.sin(tear * Math.PI) * 0.05;
      rotationZ = Math.sin(tear * Math.PI) * 0.05;
      group.rotation.y = 0;
      scale = layout.packScale * PACK_SHAPE.openScale;
      swell = 0.55 * (1 - tear) * motion;
      stripFlight = Math.max(0, elapsed - tearSeconds) * motion;
      stripOpacity = 1 - clampUnit((stripFlight - 0.35) / 0.4);
      bodyDrop = drop * drop * 2.4 * motion;
      opacity = reducedMotion
        ? 1 - clampUnit(elapsed / REDUCED_MOTION_FADE_SECONDS)
        : 1 - clampUnit((elapsed - dropStart - 0.25) / (dropSeconds - 0.25));
      lightLevel = tear * (1 - clampUnit((elapsed - 0.95) / 0.45)) * 1.15;
    } else if (phase === PackOpeningPhase.CHARGING.value) {
      const scatter = easeInOutCubic(clampUnit(elapsed / 0.9));
      target.set(slot.x * (1 + scatter * 1.2), slot.y - scatter * 4.5, slot.z - scatter * 1.5);
      group.rotation.y = slot.rotationY + scatter * 4 * motion;
      opacity = 1 - scatter;
    } else {
      target.set(slot.x, -6, slot.z);
      opacity = 0;
      snap = false;
    }

    if (snap) {
      group.position.copy(target);
    } else {
      group.position.lerp(target, ease);
    }
    group.rotation.z = rotationZ;
    group.rotation.x = rotationX;
    const scaleEase = phase === PackOpeningPhase.CHOOSING.value ? 1 : ease;
    group.scale.setScalar(group.scale.x + (scale - group.scale.x) * scaleEase);

    if (torn && opacity > 0 && torn.progress !== tear) {
      torn.progress = tear;
      peelPackStrip({ geometry: torn.sheets.stripFront, rest: sheets.stripFront, progress: tear });
      peelPackStrip({ geometry: torn.sheets.stripBack, rest: sheets.stripBack, progress: tear });
      openPackBody({ geometry: torn.sheets.bodyFront, rest: sheets.bodyFront, facing: 1, progress: tear });
      openPackBody({ geometry: torn.sheets.bodyBack, rest: sheets.bodyBack, facing: -1, progress: tear });
    }
    strip.current.position.set(
      stripFlight * 1.9,
      stripFlight * 1.5 - stripFlight * stripFlight * STRIP_GRAVITY,
      stripFlight * 0.9,
    );
    strip.current.rotation.set(stripFlight * 2.4, stripFlight * 1.1, -stripFlight * 3.2);
    strip.current.visible = stripOpacity > 0.01;
    body.current.position.y = -bodyDrop;
    body.current.scale.z = 1 + swell;
    setOpacity({ material: foil, opacity });
    setOpacity({ material: lining, opacity });
    group.visible = opacity > 0.01 && group.position.y > -4;
    if (light.current) {
      light.current.visible = lightLevel > 0.01;
      lightMaterial.uniforms.uTime!.value = time;
      lightMaterial.uniforms.uIntensity!.value = lightLevel;
      lightMaterial.uniforms.uFront!.value = tear * 1.2;
      lightMaterial.uniforms.uColor!.value.copy(hit);
    }
  });

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    onActivate(index);
  }

  return (
    <group ref={root} position={[0, -6, 0]} scale={0.8} onClick={handleClick}>
      <group ref={strip}>
        <mesh castShadow geometry={shown.stripFront} material={foil} />
        <mesh geometry={shown.stripBack} material={foil} />
        {torn ? <mesh geometry={shown.stripFront} material={lining} /> : null}
        {torn ? <mesh geometry={shown.stripBack} material={lining} /> : null}
      </group>
      <group ref={body}>
        <mesh castShadow geometry={shown.bodyFront} material={foil} />
        <mesh geometry={shown.bodyBack} material={foil} />
        {torn ? <mesh geometry={shown.bodyFront} material={lining} /> : null}
        {torn ? <mesh geometry={shown.bodyBack} material={lining} /> : null}
        {torn ? (
          <mesh
            ref={light}
            position-y={PACK_SHAPE.tearHeight + LIGHT_HEIGHT / 2 - LIGHT_DEPTH_BELOW_TEAR}
            material={lightMaterial}
            visible={false}
          >
            <planeGeometry args={[LIGHT_WIDTH, LIGHT_HEIGHT]} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
}
