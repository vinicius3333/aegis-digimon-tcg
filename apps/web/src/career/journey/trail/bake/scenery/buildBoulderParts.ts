import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; size: number; paint: SplatPainter; random: () => number };

export function buildBoulderParts({ at, size, paint, random }: Params): SplatPart[] {
  const tall = size * (0.55 + random() * 0.3);
  const centre: TrailVector = [at[0], at[1] + tall * 0.32, at[2]];
  const half: TrailVector = [size * (0.55 + random() * 0.2), tall * 0.6, size * (0.45 + random() * 0.15)];
  return [
    {
      shape: roughenSdfShape({
        shape: turnSdfShape({
          shape: createSdfBox({ centre, half, rounding: Math.min(...half) * 0.55 }),
          axis: "y",
          angle: random() * 3,
          pivot: centre,
        }),
        depth: calmScenery.rockRoughness * Math.min(1, size),
        frequency: 1.9,
      }),
      paint,
      spacing: size > 0.7 ? 0.058 : 0.045,
    },
  ];
}
