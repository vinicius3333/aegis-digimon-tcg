import { createStripePainter } from "@/career/journey/trail/bake/scenery/digital/createStripePainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

type Params = { length: number };

export function buildBarrierParts({ length }: Params): SplatPart[] {
  const foot = length / 2 - 0.25;
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.95, 0], half: [length / 2, 0.17, 0.05] }),
        createSdfBox({ centre: [0, 0.5, 0], half: [length / 2, 0.1, 0.05] }),
      ]),
      paint: createStripePainter({ tones: [propPalette.yellow[0], digitalPalette.dark[0]], width: 0.24 }),
      spacing: 0.036,
    },
    {
      shape: joinSdfShapes(
        [-foot, foot].flatMap((x) =>
          [-1, 1].map((side) =>
            createSdfCapsule({ from: [x, 1.05, side * 0.06], to: [x, -0.05, side * 0.36], radius: 0.05 }),
          ),
        ),
      ),
      paint: digitalPalette.enamel[2],
      spacing: 0.038,
    },
    {
      shape: joinSdfShapes([-foot, foot].map((x) => createSdfSphere({ centre: [x, 1.24, 0], radius: 0.13 }))),
      paint: digitalPalette.signal.amber,
      spacing: 0.034,
      kind: SplatKind.BLINK.value,
      phase: length,
    },
  ];
}
