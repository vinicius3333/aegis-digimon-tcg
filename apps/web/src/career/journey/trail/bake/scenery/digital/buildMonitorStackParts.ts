import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Monitor = { at: TrailVector; size: number; turn: number };

const MONITORS: readonly Monitor[] = [
  { at: [-0.62, 0, 0], size: 1.1, turn: 0.25 },
  { at: [0.62, 0, 0.12], size: 1, turn: -0.2 },
  { at: [-0.1, 0.94, 0], size: 0.95, turn: 0.1 },
  { at: [1.5, 0, 0.5], size: 0.72, turn: -0.55 },
];

function buildMonitorParts(size: number): SplatPart[] {
  const half = size / 2;
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, half * 0.86, 0], half: [half, half * 0.86, half * 0.45], rounding: 0.05 }),
        createSdfBox({
          centre: [0, half * 0.86, -half * 0.7],
          half: [half * 0.66, half * 0.6, half * 0.45],
          rounding: 0.1,
        }),
      ]),
      paint: ({ normal }) => (normal[1] > 0.6 ? 0xd9d2bf : 0xb9b19d),
      spacing: 0.044,
    },
    {
      shape: createSdfBox({
        centre: [-half * 0.12, half * 0.9, half * 0.46],
        half: [half * 0.7, half * 0.6, 0.03],
        rounding: 0.02,
      }),
      paint: ({ position: [x, y] }) => {
        const row = Math.floor(y / 0.09);
        const isText = (y / 0.09) % 1 < 0.6 && getSplatNoise({ x: Math.floor(x / 0.07), y: row, z: 2 }) > 0.52;
        return isText ? digitalPalette.matrix[1] : 0x18814f;
      },
      spacing: 0.034,
      kind: SplatKind.GLOW.value,
    },
  ];
}

export function buildMonitorStackParts(): SplatPart[] {
  return MONITORS.flatMap(({ at, size, turn }) => placeSplatParts({ parts: buildMonitorParts(size), turn, at }));
}
