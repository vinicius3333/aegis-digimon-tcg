import { createWoodPainter } from "@/career/journey/trail/bake/scenery/createWoodPainter";
import { buildDigiEggParts } from "@/career/journey/trail/bake/scenery/digital/buildDigiEggParts";
import { buildMeatParts } from "@/career/journey/trail/bake/scenery/digital/buildMeatParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfValance } from "@/career/journey/trail/bake/sdf/createSdfValance";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const HALF_WIDTH = 1.75;
const AWNING = { half: 2.05, top: 2.75, middle: 0.35, depth: 1.25, stripe: 0.41, tilt: 0.3 } as const;
const PLANK = 0.35;
const SIGN = { y: 0.45, width: 0.72, height: 0.33 } as const;
const PACKS = [0.75, 1.1, 1.45] as const;
const { shell, signal, enamel, meat, toy, dark } = digitalPalette;
const boards = { plain: shell[1], deep: 0xcfae78, seam: 0xa9875a } as const;

function paintSign(x: number, y: number): number {
  if (Math.abs(x) > SIGN.width - 0.06 || Math.abs(y) > SIGN.height - 0.06) {
    return signal.red;
  }
  const along = x * 0.9 + y * 0.44;
  const across = y * 0.9 - x * 0.44;
  if (Math.hypot(along / 0.27, across / 0.17) < 1) {
    return Math.hypot(along + 0.08, across - 0.06) < 0.045 ? meat[2] : meat[0];
  }
  const isBone = Math.abs(across) < 0.04 && Math.abs(along) < 0.42;
  const isKnob = Math.hypot(Math.abs(along) - 0.42, Math.abs(across) - 0.045) < 0.062;
  return isBone || isKnob ? enamel[0] : signal.amber;
}

export function buildShopStallParts(): SplatPart[] {
  const front = AWNING.middle + AWNING.depth;
  const awning = joinSdfShapes([
    createSdfBox({ centre: [0, AWNING.top, AWNING.middle], half: [AWNING.half, 0.06, AWNING.depth] }),
    createSdfValance({
      half: AWNING.half,
      top: AWNING.top,
      front: front + 0.03,
      stripe: AWNING.stripe,
      straight: 0.08,
    }),
  ]);
  return [
    {
      shape: joinSdfShapes([
        ...[-HALF_WIDTH, HALF_WIDTH].flatMap((x) => [
          createSdfBox({ centre: [x, 1.35, -0.75], half: [0.09, 1.7, 0.09] }),
          createSdfBox({ centre: [x, 1.15, 0.78], half: [0.09, 1.35, 0.09] }),
        ]),
        createSdfBox({ centre: [0, 0.98, 0.6], half: [HALF_WIDTH + 0.14, 0.07, 0.48] }),
        createSdfBox({ centre: [0, 1.66, -0.6], half: [HALF_WIDTH, 0.045, 0.16] }),
      ]),
      paint: createWoodPainter("x"),
      spacing: 0.048,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.42, 0.55], half: [HALF_WIDTH, 0.52, 0.3] }),
        createSdfBox({ centre: [0, 1.5, -0.78], half: [HALF_WIDTH, 1.2, 0.05] }),
      ]),
      paint: ({ position: [x, y], normal }) => {
        const plank = x / PLANK;
        if (Math.abs(normal[2]) > 0.6 && Math.abs(plank - Math.round(plank)) * PLANK < 0.016) {
          return boards.seam;
        }
        return y < 0.14 ? boards.deep : boards.plain;
      },
      spacing: 0.056,
    },
    {
      shape: createSdfBox({ centre: [0, SIGN.y, 0.87], half: [SIGN.width, SIGN.height, 0.05] }),
      paint: ({ position: [x, y], normal }) => (normal[2] > 0.6 ? paintSign(x, y - SIGN.y) : signal.red),
      spacing: 0.036,
    },
    {
      shape: turnSdfShape({ shape: awning, axis: "x", angle: AWNING.tilt, pivot: [0, AWNING.top, AWNING.middle] }),
      paint: ({ position: [x], normal }) =>
        Math.floor((x - normal[0] * 0.05) / AWNING.stripe + 40) % 2 === 0 ? signal.red : enamel[0],
      spacing: 0.048,
    },
    ...buildMeatParts({ at: [-1.2, 1.02, 0.65], size: 0.52, turn: 0.4 }),
    ...buildMeatParts({ at: [-0.65, 1.02, 0.55], size: 0.52, turn: -0.3 }),
    ...buildDigiEggParts({
      at: [0.2, 1.05, 0.6],
      height: 0.62,
      pattern: EggPattern.SPOTS.value,
      mark: signal.blue,
    }),
    ...PACKS.map((x, index): SplatPart => {
      const z = 0.6 - index * 0.05;
      return {
        shape: createSdfBox({ centre: [x, 1.25, z], half: [0.13, 0.19, 0.045] }),
        paint: ({ position: [atX, y] }) => {
          if (Math.abs(y - 1.25) > 0.145) {
            return enamel[1];
          }
          return Math.hypot(atX - x, (y - 1.25) * 0.8) < 0.065 ? shell[0] : toy[index]!;
        },
        spacing: 0.032,
      };
    }),
    ...[-1.35, -0.95, 0.75, 1.15].map((x, index): SplatPart => ({
      shape: createSdfBox({ centre: [x, 1.85, -0.6], half: [0.15, 0.15, 0.1] }),
      paint: ({ position: [, y] }) => (Math.abs(y - 1.85) < 0.035 ? enamel[0] : toy[(index + 1) % toy.length]!),
      spacing: 0.044,
    })),
    {
      shape: createSdfBox({ centre: [0, 2.3, -0.68], half: [0.55, 0.22, 0.04] }),
      paint: ({ position: [x, y] }) => {
        if (Math.abs(x) > 0.5 || Math.abs(y - 2.3) > 0.17) {
          return dark[2];
        }
        return Math.abs(y - 2.35) < 0.03 || (Math.abs(y - 2.24) < 0.03 && x < 0.1) ? digitalPalette.data[1] : dark[0];
      },
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    },
  ];
}
