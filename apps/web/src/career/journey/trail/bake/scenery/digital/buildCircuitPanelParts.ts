import { createTonePainter } from "@/career/journey/trail/bake/scenery/createTonePainter";
import { createCircuitPainter } from "@/career/journey/trail/bake/scenery/digital/createCircuitPainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

type Params = { halfWidth: number; halfHeight: number };

export function buildCircuitPanelParts({ halfWidth, halfHeight }: Params): SplatPart[] {
  const paint = createCircuitPainter({
    board: createTonePainter({ tones: digitalPalette.board, frequency: 1.6 }),
    trace: digitalPalette.matrix[0],
    pitch: 0.34,
  });
  return [
    {
      shape: createSdfBox({ centre: [0, halfHeight, 0], half: [halfWidth, halfHeight, 0.14] }),
      paint,
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [-halfWidth * 0.4, halfHeight * 1.2, 0.18], half: [0.3, 0.3, 0.09] }),
        createSdfBox({ centre: [halfWidth * 0.45, halfHeight * 0.6, 0.18], half: [0.38, 0.17, 0.09] }),
      ]),
      paint: ({ normal }) => (normal[2] > 0.6 ? digitalPalette.dark[0] : digitalPalette.enamel[1]),
      spacing: 0.038,
    },
  ];
}
