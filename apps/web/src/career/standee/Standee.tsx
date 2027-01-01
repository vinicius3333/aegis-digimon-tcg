import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Mesh, type Texture } from "three";
import { trailCardLayer } from "@/career/journey/trail/scene/trailCardLayer";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import { buildStandeeGeometry } from "@/career/standee/buildStandeeGeometry";
import { createStandeeMaterial } from "@/career/standee/createStandeeMaterial";
import { getStandeeLight } from "@/career/standee/getStandeeLight";
import type { StandeeShape } from "@/career/standee/StandeeShape";
import type { StandeeSpot } from "@/career/standee/StandeeSpot";

const SELECTED = { turn: 0.07, lift: 0.047, size: 1, tone: 1 } as const;
const RESTING = { turn: 0.3, lift: 0.01, size: 0.92, tone: 0.8 } as const;
const EASE = 12;
const SETTLED = 0.002;
const TINT = 0.3;
const FADED = { resting: 0.6, selected: 0.25 } as const;

type Props = {
  shape: StandeeShape;
  texture: Texture;
  spot: Readonly<StandeeSpot>;
  height: number;
  maximumWidth: number;
  lean: number;
  isSelected: boolean;
  isAway?: boolean;
  isFaded?: boolean;
  isClear: boolean;
  isShowcase?: boolean;
  light: number;
  night: TrailVector;
  reducedMotion: boolean;
};

export function Standee({
  shape,
  texture,
  spot,
  height,
  maximumWidth,
  lean,
  isSelected,
  isAway = false,
  isFaded = false,
  isClear,
  isShowcase = false,
  light,
  night,
  reducedMotion,
}: Props) {
  const mesh = useRef<Mesh>(null);
  const share = useRef(isSelected ? 1 : 0);
  const presence = useRef(isAway ? 0 : 1);
  const size = Math.min(height, (maximumWidth * shape.height) / shape.width);
  const geometry = useMemo(() => buildStandeeGeometry({ shape, lean, isShowcase }), [shape, lean, isShowcase]);
  const material = useMemo(
    () => createStandeeMaterial({ map: texture, isClear, isShowcase }),
    [texture, isClear, isShowcase],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => mesh.current?.layers.set(trailCardLayer), []);

  useFrame(({ camera, invalidate }, delta) => {
    const standee = mesh.current;
    if (!standee) {
      return;
    }
    for (const [part, goal] of [
      [share, isSelected ? 1 : 0],
      [presence, isAway ? 0 : 1],
    ] as const) {
      const eased = MathUtils.damp(part.current, goal, EASE, Math.min(delta, 0.05));
      part.current = reducedMotion || Math.abs(eased - goal) < SETTLED ? goal : eased;
      if (part.current !== goal) {
        invalidate();
      }
    }
    const blend = (key: keyof typeof SELECTED) => MathUtils.lerp(RESTING[key], SELECTED[key], share.current);
    const { x, y, z, scale } = spot;
    standee.position.set(x, y, z);
    standee.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) + blend("turn") * (x > 0 ? -1 : 1);
    standee.scale.setScalar(size * scale * blend("size") * presence.current);
    standee.visible = presence.current > 0;
    const { uniforms } = material;
    const brightest = Math.max(...night) * (1 - TINT);
    const [red, green, blue] = night;
    uniforms.lift!.value = blend("lift");
    uniforms.faded!.value = isFaded ? MathUtils.lerp(FADED.resting, FADED.selected, share.current) : 0;
    uniforms.light!.value = getStandeeLight({ light, selectedShare: share.current });
    uniforms.tone!.value.set(red, green, blue).multiplyScalar(TINT).addScalar(brightest).multiplyScalar(blend("tone"));
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}
