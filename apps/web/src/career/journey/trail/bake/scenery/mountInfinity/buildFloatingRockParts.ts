import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { infinityPalette } from "@/career/journey/trail/bake/scenery/mountInfinity/infinityPalette";
import { blendSdfShapes } from "@/career/journey/trail/bake/sdf/blendSdfShapes";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfShard } from "@/career/journey/trail/bake/sdf/createSdfShard";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; size: number; bone: number; paint: SplatPainter };

export function buildFloatingRockParts({ at, size, bone, paint }: Params): SplatPart[] {
  const [x, y, z] = at;
  const root = turnSdfShape({
    shape: createSdfShard({ base: at, height: 1.9 * size, radius: 0.85 * size, sides: 5 }),
    axis: "z",
    angle: Math.PI,
    pivot: at,
  });
  return [
    {
      shape: roughenSdfShape({
        shape: blendSdfShapes({
          shapes: [createSdfEllipsoid({ centre: at, radii: [1.15 * size, 0.42 * size, 0.95 * size] }), root],
          softness: 0.3 * size,
        }),
        depth: 0.09 * size,
        frequency: 1.5,
      }),
      paint,
      spacing: 0.06,
      bone,
    },
    ...buildDataCubeParts({
      at: [x, y + 1.05 * size, z],
      size: 0.85 * size,
      turn: size * 3,
      tones: infinityPalette.rune,
      bone,
    }),
  ];
}
