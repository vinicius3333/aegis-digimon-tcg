import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const STONES = 15;
const HALF_SPAN = 6;
const RISE = 7.1;
const SQUARENESS = 2.7;

type Params = { at: TrailVector; paint: SplatPainter; random: () => number };

function getArchPoint(amount: number): readonly [number, number] {
  const angle = Math.PI * amount;
  const across = Math.cos(angle);
  const up = Math.sin(angle);
  return [
    Math.sign(across) * Math.abs(across) ** (2 / SQUARENESS) * HALF_SPAN,
    Math.abs(up) ** (2 / SQUARENESS) * RISE,
  ];
}

export function buildArchParts({ at, paint, random }: Params): SplatPart[] {
  return Array.from({ length: STONES }, (_, index) => {
    const amount = index / (STONES - 1);
    const [x, y] = getArchPoint(amount);
    const [beforeX, beforeY] = getArchPoint(Math.max(0, amount - 0.03));
    const [afterX, afterY] = getArchPoint(Math.min(1, amount + 0.03));
    const heading = Math.atan2(afterY - beforeY, afterX - beforeX);
    const legs = Math.abs(amount - 0.5) * 2;
    const centre: TrailVector = [at[0] + x, at[1] + y, at[2] + (random() - 0.5) * 0.5];
    return {
      shape: roughenSdfShape({
        shape: turnSdfShape({
          shape: turnSdfShape({
            shape: createSdfBox({
              centre,
              half: [1.18 + random() * 0.3, 0.82 + legs * 0.35 + random() * 0.2, 1.05 + legs * 0.5 + random() * 0.25],
              rounding: 0.34,
            }),
            axis: "z",
            angle: heading,
            pivot: centre,
          }),
          axis: "y",
          angle: (random() - 0.5) * 0.35,
          pivot: centre,
        }),
        depth: calmScenery.rockRoughness * 1.6,
        frequency: 1.1,
      }),
      paint,
      spacing: 0.08,
      bone: SplatBone.FADE.value,
    };
  });
}
