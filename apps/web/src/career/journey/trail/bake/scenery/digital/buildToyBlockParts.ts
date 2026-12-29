import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; size: number; turn: number; tone: number };

const { toy, enamel } = digitalPalette;

function isOnSymbol(across: number, up: number, symbol: number): boolean {
  if (symbol === 0) {
    return Math.abs(Math.hypot(across, up) - 0.42) < 0.14;
  }
  if (symbol === 1) {
    return up > -0.42 && Math.abs(across) < (0.52 - up) * 0.55;
  }
  return Math.abs(Math.abs(across) - Math.abs(up)) < 0.17 && Math.abs(across) < 0.52;
}

export function buildToyBlockParts({ at, size, turn, tone }: Params): SplatPart[] {
  const half = size / 2;
  return placeSplatParts({
    parts: [
      {
        shape: createSdfBox({ centre: [0, half - 0.04, 0], half: [half, half, half], rounding: size * 0.06 }),
        paint: ({ position: [x, y, z], normal }) => {
          const face = Math.abs(normal[1]) > 0.7 ? 1 : Math.abs(normal[0]) > 0.7 ? 0 : 2;
          const across = (face === 0 ? z : x) / half;
          const up = (face === 1 ? z : y - half + 0.04) / half;
          if (Math.max(Math.abs(across), Math.abs(up)) > 0.8) {
            return toy[tone % toy.length]!;
          }
          return isOnSymbol(across, up, (face + tone) % 3) ? toy[(tone + face + 1) % toy.length]! : enamel[0];
        },
        spacing: 0.046,
      },
    ],
    turn,
    at,
  });
}
