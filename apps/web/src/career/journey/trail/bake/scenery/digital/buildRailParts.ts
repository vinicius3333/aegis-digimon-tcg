import { createWoodPainter } from "@/career/journey/trail/bake/scenery/createWoodPainter";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const HALF_GAUGE = 0.72;
const SLEEPER_GAP = 0.72;

type Params = { from: number; to: number };

export function buildRailParts({ from, to }: Params): SplatPart[] {
  const middle = (from + to) / 2;
  const sleepers = Array.from({ length: Math.floor((to - from) / SLEEPER_GAP) }, (_, index) => {
    const x = from + 0.3 + index * SLEEPER_GAP;
    return createSdfBox({ centre: [x, 0.05, 0], half: [0.14, 0.09, 1.1] });
  });
  return [
    { shape: joinSdfShapes(sleepers), paint: createWoodPainter("z"), spacing: 0.05 },
    {
      shape: joinSdfShapes(
        [-HALF_GAUGE, HALF_GAUGE].map((z) =>
          createSdfBox({ centre: [middle, 0.2, z], half: [(to - from) / 2, 0.08, 0.05] }),
        ),
      ),
      paint: ({ normal }) => (normal[1] > 0.5 ? propPalette.steel[1] : propPalette.steel[2]),
      spacing: 0.042,
    },
  ];
}
