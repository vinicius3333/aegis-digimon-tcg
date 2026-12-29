import { createCircuitPainter } from "@/career/journey/trail/bake/scenery/digital/createCircuitPainter";
import { infinityPalette } from "@/career/journey/trail/bake/scenery/mountInfinity/infinityPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

type Params = { height: number };

export function buildDataPylonParts({ height }: Params): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, height / 2 - 0.2, 0], half: [0.34, height / 2 + 0.2, 0.34] }),
        createSdfBox({ centre: [0, 0.1, 0], half: [0.6, 0.24, 0.6] }),
      ]),
      paint: ({ normal }) => (normal[1] > 0.6 ? infinityPalette.metal[2] : infinityPalette.metal[1]),
      spacing: 0.046,
    },
    {
      shape: createSdfBox({ centre: [0, height / 2 + 0.1, 0.34], half: [0.22, height / 2 - 0.35, 0.035] }),
      paint: createCircuitPainter({ board: 0x14402f, trace: infinityPalette.rune[0], pitch: 0.2 }),
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: createSdfBox({ centre: [0, height + 0.16, 0], half: [0.22, 0.14, 0.22] }),
      paint: infinityPalette.rune[1],
      spacing: 0.04,
      kind: SplatKind.BLINK.value,
      phase: height * 2,
    },
  ];
}
