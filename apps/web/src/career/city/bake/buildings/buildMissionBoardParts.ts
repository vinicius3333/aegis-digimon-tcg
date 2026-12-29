import { createWoodPainter } from "@/career/journey/trail/bake/scenery/createWoodPainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfValance } from "@/career/journey/trail/bake/sdf/createSdfValance";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const MIDDLE = 2.35;
const ROW = 0.62;
const TARGET: TrailVector = [0, 4.6, 0.1];
const AWNING = { pivot: [0, 3.95, 0.4], tilt: 0.3, half: 2.75, stripe: 0.5, front: 1.315 } as const;
const BENCH = { z: 1.35, legs: [-1.15, 1.15] } as const;
const PANEL = { back: 0x123c70, card: 0x1f5ca6, dim: 0x7fb4e8 } as const;
const { signal, enamel, data, dark, concrete, matrix } = digitalPalette;

function paintBadge(x: number, y: number, isDone: boolean): number {
  if (isDone) {
    const isTick = x < -0.03 ? Math.abs(y - 0.03 + (x + 0.03)) < 0.035 : Math.abs(y - (x + 0.03) * 1.2 + 0.03) < 0.045;
    return isTick && Math.abs(x) < 0.12 && Math.abs(y) < 0.12 ? dark[0] : matrix[0];
  }
  return Math.abs(x) < 0.028 && ((y > -0.03 && y < 0.12) || (y > -0.12 && y < -0.07)) ? dark[0] : signal.amber;
}

function paintScreen(x: number, y: number): number {
  const row = Math.round((y - MIDDLE) / ROW);
  const up = y - MIDDLE - row * ROW;
  const isCard = Math.abs(row) <= 1 && Math.abs(x + 0.025) < 1.79 && Math.abs(up) < 0.23;
  if (!isCard) {
    return PANEL.back;
  }
  if (Math.abs(x + 1.55) < 0.165 && Math.abs(up) < 0.165) {
    return paintBadge(x + 1.55, up, row === 1);
  }
  const length = [2.05, 1.5, 1.8][row + 1]!;
  if (x > -1.24 && x < -1.24 + length && Math.abs(up - 0.075) < 0.052) {
    return data[1];
  }
  if (x > -1.24 && x < -1.24 + length * 0.62 && Math.abs(up + 0.1) < 0.034) {
    return PANEL.dim;
  }
  return Math.hypot(x - 1.48, up) < 0.11 ? signal.amber : PANEL.card;
}

function getStripe(x: number): number {
  return Math.floor(x / AWNING.stripe + 40) % 2 === 0 ? signal.blue : enamel[0];
}

export function buildMissionBoardParts(): SplatPart[] {
  const { pivot, tilt } = AWNING;
  const awning = joinSdfShapes([
    createSdfBox({ centre: pivot, half: [AWNING.half, 0.07, 0.95] }),
    createSdfValance({ half: AWNING.half, top: pivot[1], front: AWNING.front, stripe: AWNING.stripe }),
  ]);
  const turnTarget = (shape: SdfShape) => turnSdfShape({ shape, axis: "x", angle: Math.PI / 2 - 0.25, pivot: TARGET });
  return [
    {
      shape: joinSdfShapes([
        ...[-2.45, 2.45].map((x) => createSdfBox({ centre: [x, 1.95, 0], half: [0.15, 2.15, 0.18] })),
        createSdfBox({ centre: [0, MIDDLE + 1.17, 0.06], half: [2.4, 0.1, 0.32] }),
        createSdfBox({ centre: [0, MIDDLE - 1.17, 0.06], half: [2.4, 0.1, 0.32] }),
        ...[-2.22, 2.22].map((x) => createSdfBox({ centre: [x, MIDDLE, 0.06], half: [0.1, 1.2, 0.32] })),
      ]),
      paint: signal.blue,
      spacing: 0.054,
    },
    { shape: createSdfBox({ centre: [0, MIDDLE, -0.02], half: [2.3, 1.15, 0.16] }), paint: 0x2457ad, spacing: 0.058 },
    {
      shape: joinSdfShapes(
        [-2.45, 2.45].flatMap((x) => [
          createSdfBox({ centre: [x, 0.08, 0], half: [0.34, 0.24, 0.38], rounding: 0.05 }),
          createSdfBox({ centre: [x, MIDDLE - 1.6, 0], half: [0.2, 0.07, 0.23] }),
        ]),
      ),
      paint: concrete[1],
      spacing: 0.05,
    },
    {
      shape: createSdfBox({ centre: [0, MIDDLE, 0.29], half: [2.12, 1.06, 0.05] }),
      paint: ({ position: [x, y] }) => paintScreen(x, y),
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: turnSdfShape({ shape: awning, axis: "x", angle: tilt, pivot }),
      paint: ({ position: [x] }) => getStripe(x),
      spacing: 0.046,
    },
    {
      shape: turnTarget(
        createSdfCylinder({ base: [TARGET[0], TARGET[1] - 0.06, TARGET[2]], height: 0.18, radius: 0.78 }),
      ),
      paint: ({ position: [x, y, z] }) => {
        const reach = Math.hypot(x - TARGET[0], y - TARGET[1], z - TARGET[2]);
        return reach < 0.2 || (reach > 0.38 && reach < 0.58) ? signal.red : enamel[0];
      },
      spacing: 0.04,
    },
    {
      shape: joinSdfShapes([
        turnTarget(
          createSdfCylinder({
            base: [TARGET[0], TARGET[1] - 0.12, TARGET[2]],
            height: 0.2,
            radius: 0.87,
          }),
        ),
        createSdfBox({ centre: [0, 3.95, -0.06], half: [0.1, 0.5, 0.08] }),
      ]),
      paint: signal.blue,
      spacing: 0.044,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.56, BENCH.z - 0.19], half: [1.6, 0.06, 0.16] }),
        createSdfBox({ centre: [0, 0.56, BENCH.z + 0.19], half: [1.6, 0.06, 0.16] }),
      ]),
      paint: createWoodPainter("x"),
      spacing: 0.044,
    },
    {
      shape: joinSdfShapes(
        BENCH.legs.map((x) => createSdfBox({ centre: [x, 0.18, BENCH.z], half: [0.16, 0.34, 0.34] })),
      ),
      paint: concrete[1],
      spacing: 0.05,
    },
  ];
}
