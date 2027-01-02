import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { isOnEggPattern } from "@/career/journey/trail/bake/scenery/digital/isOnEggPattern";
import { createSdfEgg } from "@/career/journey/trail/bake/sdf/createSdfEgg";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const BASE: TrailVector = [0, 0.04, 0];
const HEIGHT = 1.5;
const MARK = 0.025;
const ROCKING = 0.035;

function getRocking(position: TrailVector): number {
  return ROCKING * Math.max(0, position[1]);
}

export function buildMarkerParts(): SplatPart[] {
  const egg = createSdfEgg({ base: BASE, height: HEIGHT });
  return [
    {
      shape: egg,
      paint: 0xffffff,
      spacing: 0.045,
      kind: SplatKind.TINT.value,
      sway: getRocking,
    },
    {
      shape: {
        measure: (x, y, z) => {
          const isMarked = [EggPattern.ZIGZAG.value, EggPattern.SPOTS.value].some(
            (pattern) =>
              (pattern === EggPattern.ZIGZAG.value) === y < BASE[1] + HEIGHT * 0.6 &&
              isOnEggPattern({ position: [x, y, z], base: BASE, height: HEIGHT, pattern }),
          );
          return Math.max(egg.measure(x, y, z) - MARK, isMarked ? -1 : 0.08);
        },
        bounds: egg.bounds,
      },
      paint: digitalPalette.shell[0],
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
      sway: getRocking,
    },
  ];
}
