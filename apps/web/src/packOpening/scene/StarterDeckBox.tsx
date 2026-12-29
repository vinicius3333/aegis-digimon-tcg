import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { BackSide, CanvasTexture, DoubleSide, MathUtils, SRGBColorSpace, type Group } from "three";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";
import type { StageLayout } from "@/packOpening/scene/getStageLayout";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";
import { PACK_TEAR_TIMELINE } from "@/packOpening/scene/packTearTimeline";
import { starterBoxShape } from "@/packOpening/scene/starterBoxShape";

type Props = {
  cover: HTMLCanvasElement;
  layout: StageLayout;
  phase: PackOpeningPhase;
  phaseStartedAt: RefObject<number>;
  playbackRate: number;
  hasGloss: boolean;
};

const { width, height, depth, tabHeight, lidPrintHeight, pitch, yaw } = starterBoxShape;
const SCALE = PACK_SHAPE.height / (height + tabHeight + lidPrintHeight);
const SIDES = [-1, 1];

function createSurfaces(cover: HTMLCanvasElement) {
  const print = new CanvasTexture(cover);
  print.colorSpace = SRGBColorSpace;
  print.anisotropy = 8;
  function face(x: number, y: number, w: number, h: number) {
    const texture = print.clone();
    texture.repeat.set((w - 1) / cover.width, (h - 1) / cover.height);
    texture.offset.set((x + 0.5) / cover.width, (y + 0.5) / cover.height);
    return texture;
  }
  const surfaces = {
    front: face(0, 0, width, height),
    side: face(width, 0, depth, height),
    lid: face(16, height, width - 32, lidPrintHeight),
    tab: face(0, height + lidPrintHeight, width, tabHeight),
  };
  print.dispose();
  return surfaces;
}

export function StarterDeckBox({ cover, layout, phase, phaseStartedAt, playbackRate, hasGloss }: Props) {
  const box = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const flaps = useRef<Group>(null);
  const textures = useMemo(() => createSurfaces(cover), [cover]);

  useEffect(
    () => () => {
      for (const texture of Object.values(textures)) {
        texture.dispose();
      }
    },
    [textures],
  );

  useFrame(({ clock }) => {
    const root = box.current;
    const hinge = lid.current;
    if (!root || !hinge || !flaps.current) {
      return;
    }
    const elapsed = (clock.elapsedTime - phaseStartedAt.current) * playbackRate;
    const idle = phase === PackOpeningPhase.CHOOSING.value;
    const burst = phase === PackOpeningPhase.BURST.value;
    const time = burst ? elapsed : 0;
    const charge = burst ? 1 : idle ? 0 : MathUtils.smoothstep(elapsed, 0, PackOpeningPhase.CHARGING.durationSeconds);
    const open = MathUtils.smoothstep(time, 0, PACK_TEAR_TIMELINE.riseStart);
    const spread = MathUtils.smoothstep(time, 0.17, PACK_TEAR_TIMELINE.riseStart);
    const drop = MathUtils.clamp((time - PACK_TEAR_TIMELINE.dropStart) / PACK_TEAR_TIMELINE.dropSeconds, 0, 1);
    const shake = charge * charge * (1 - open) * 0.012;
    const drift = Math.sin(clock.elapsedTime * 1.1) * (1 - charge);
    root.visible = (idle || phase === PackOpeningPhase.CHARGING.value || burst) && drop < 1;
    root.scale.setScalar(MathUtils.lerp(layout.restScale, layout.packScale, charge) * SCALE);
    root.position.set(...layout.chargePosition);
    root.position.y += (drift * 0.016 + 0.07 * Math.sin(charge * Math.PI) - 4 * drop * drop) * layout.packScale;
    root.rotation.set(
      pitch + 0.08 * charge - 0.29 * open - 0.24 * drop,
      yaw + drift * 0.07 - 0.83 * charge + 0.29 * open,
      shake * Math.sin(elapsed * 74) - 0.32 * drop,
    );
    hinge.rotation.x = -Math.PI * 0.47 * open;
    flaps.current.children.forEach((flap, index) => {
      flap.rotation.z = -SIDES[index]! * Math.PI * 0.63 * spread;
    });
  });

  const finish = { roughness: 0.49, clearcoat: hasGloss ? 0.38 : 0, clearcoatRoughness: 0.31, metalness: 0.04 };
  return (
    <group ref={box}>
      <group position={[0, (height - tabHeight) / 2, 0]}>
        <mesh position={[0, -height / 2, 0]}>
          <boxGeometry args={[width, height, depth]} />
          <meshPhysicalMaterial attach="material-0" {...finish} map={textures.side} />
          <meshPhysicalMaterial attach="material-1" {...finish} map={textures.side} />
          <meshStandardMaterial attach="material-2" visible={false} />
          <meshStandardMaterial attach="material-3" color="#141833" />
          <meshPhysicalMaterial attach="material-4" {...finish} map={textures.front} />
          <meshStandardMaterial attach="material-5" color="#141833" />
        </mesh>
        <mesh position={[0, -height / 2, 0]}>
          <boxGeometry args={[width - 2, height - 60, depth - 2]} />
          <meshStandardMaterial color="#312946" />
        </mesh>
        <mesh position={[0, -44, 0]}>
          <boxGeometry args={[width - 22, 66, depth - 18]} />
          <meshStandardMaterial color="#e3e4ee" />
        </mesh>
        <mesh position={[0, tabHeight / 2, -depth / 2]}>
          <planeGeometry args={[width, tabHeight]} />
          <meshPhysicalMaterial {...finish} map={textures.tab} alphaTest={0.45} side={DoubleSide} />
        </mesh>
        <group ref={flaps}>
          {SIDES.map((side) => (
            <group key={side} position={[(side * width) / 2, -3, 0]}>
              <mesh position={[(-side * depth) / 4, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[depth / 2, depth - 4]} />
                <meshStandardMaterial color="#a3a8c4" side={DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>
        <group ref={lid} position={[0, 0, -depth / 2]}>
          <mesh position={[0, 0, depth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[width, depth]} />
            <meshStandardMaterial roughness={0.87} envMapIntensity={0.28} map={textures.lid} />
          </mesh>
          <mesh position={[0, -1, depth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[width, depth]} />
            <meshStandardMaterial color="#a3a8c4" side={BackSide} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
