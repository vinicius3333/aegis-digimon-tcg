import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { TrailStop } from "@/career/journey/trail/TrailLayout";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

const LENS = { back: 12, up: 4, fieldOfView: 47, drop: 0.028 } as const;
const CLOSE_FADE_OFF = 4;
const landmarkTurns: Readonly<Record<string, number>> = {
  "native-forest": 26,
  "drill-tunnel": 10,
  "great-canyon": 28,
  "misty-trees": 50,
  "factorial-town": 21,
  freezeland: 46,
  "gear-savanna": 26,
  "mount-infinity": -8,
};

type Props = { stop: TrailStop };

export function TrailStillFraming({ stop: { x, y, z, region } }: Props) {
  const pedestal = useMemo(() => new Vector3(x, y + trailStopShape.pedestalHeight, z), [x, y, z]);
  const turn = MathUtils.degToRad(landmarkTurns[region.id] ?? 0);

  useFrame(({ camera, size: { width, height } }) => {
    const lens = camera as PerspectiveCamera;
    lens.fov = LENS.fieldOfView;
    lens.position.set(-Math.sin(turn) * LENS.back, LENS.up, Math.cos(turn) * LENS.back).add(pedestal);
    lens.lookAt(pedestal);
    lens.setViewOffset(width, height, 0, -LENS.drop * height, width, height);
    lens.projectionMatrix.multiplyScalar(CLOSE_FADE_OFF);
    lens.updateMatrixWorld();
  });

  return null;
}
