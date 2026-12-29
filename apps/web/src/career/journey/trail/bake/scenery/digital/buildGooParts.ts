import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { createTonePainter } from "@/career/journey/trail/bake/scenery/createTonePainter";
import { isOnCrack } from "@/career/journey/trail/bake/scenery/isOnCrack";
import { blendSdfShapes } from "@/career/journey/trail/bake/sdf/blendSdfShapes";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

type Pool = { x: number; z: number; wide: number; long: number };

type Params = {
  pools: readonly Pool[];
  level: number;
  tones: readonly [number, number, number];
  crust: readonly [number, number, number];
};

export function buildGooParts({ pools, level, tones, crust }: Params): SplatPart[] {
  function buildSheet(grow: number, height: number): SdfShape {
    return blendSdfShapes({
      shapes: pools.map(({ x, z, wide, long }) =>
        createSdfEllipsoid({ centre: [x, level, z], radii: [wide + grow, height, long + grow] }),
      ),
      softness: 0.5,
    });
  }
  return [
    {
      shape: roughenSdfShape({ shape: buildSheet(0.3, 0.12), depth: 0.08, frequency: 2.2 }),
      paint: createTonePainter({ tones: crust, frequency: 1.8 }),
      spacing: 0.055,
    },
    {
      shape: buildSheet(0, 0.2),
      paint: ({ position: [x, , z] }) => {
        if (isOnCrack({ position: [x, 0, z], frequency: [1.1, 1, 0.8], width: 0.07 })) {
          return tones[1];
        }
        return getSplatNoise({ x: x * 1.5, y: 3, z: z * 1.2 }) > 0.68 ? tones[2] : tones[0];
      },
      spacing: 0.055,
      kind: SplatKind.GLOW.value,
    },
  ];
}
