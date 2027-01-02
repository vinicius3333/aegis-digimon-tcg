import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const HALF = 0.62;
const HEIGHT = 2.7;
const POST = 0.075;
const ROOF_LIGHT = 0xf26a5e;
const SIGN = { y: HEIGHT + 0.06, cell: 0.044, columns: 11 } as const;
const LETTERS = ["###.###.#..", ".#..#...#..", ".#..##..#..", ".#..#...#..", ".#..###.###"] as const;
const KEYS = { x: 0.13, y: 1.4, pitch: 0.105, half: 0.034 } as const;
const { signal, enamel, glass, phone, dark, matrix } = digitalPalette;

type Params = { isSnowy?: boolean };

function isOnLetter(x: number, y: number): boolean {
  const column = Math.floor(x / SIGN.cell + SIGN.columns / 2);
  const row = Math.floor((SIGN.y - y) / SIGN.cell + LETTERS.length / 2);
  return LETTERS[row]?.[column] === "#";
}

function paintPhone(x: number, y: number): number {
  if (Math.abs(x - KEYS.x) < 0.15 && Math.abs(y - 1.76) < 0.075) {
    return matrix[2];
  }
  const [column, row] = [(x - KEYS.x) / KEYS.pitch, (y - KEYS.y) / KEYS.pitch];
  const isKey =
    Math.abs(column) < 1.4 &&
    Math.abs(row) < 1.4 &&
    Math.max(Math.abs(column - Math.round(column)), Math.abs(row - Math.round(row))) * KEYS.pitch < KEYS.half;
  return isKey ? enamel[0] : phone[0];
}

export function buildPhoneBoothParts({ isSnowy = false }: Params): SplatPart[] {
  const corners = [-1, 1].flatMap((sideX) => [-1, 1].map((sideZ) => [sideX * HALF, sideZ * HALF] as const));
  return [
    {
      shape: joinSdfShapes([
        ...corners.map(([x, z]) =>
          createSdfBox({ centre: [x, HEIGHT / 2 - 0.1, z], half: [POST, HEIGHT / 2 + 0.1, POST] }),
        ),
        createSdfBox({ centre: [0, 0.05, 0], half: [HALF + 0.12, 0.12, HALF + 0.12] }),
        createSdfBox({ centre: [0, HEIGHT + 0.04, 0], half: [HALF + 0.12, 0.2, HALF + 0.12] }),
        createSdfBox({ centre: [0, HEIGHT + 0.28, 0], half: [HALF - 0.04, 0.06, HALF - 0.04] }),
        ...[-1, 1].flatMap((side) =>
          [1.36, 0.3].map((y) => createSdfBox({ centre: [side * HALF, y, 0], half: [0.05, 0.05, HALF] })),
        ),
        createSdfBox({ centre: [0, 0.3, -HALF], half: [HALF, 0.05, 0.05] }),
      ]),
      paint: ({ normal, position: [, y] }) => {
        if (normal[1] < 0.6) {
          return signal.red;
        }
        return isSnowy && y > HEIGHT ? enamel[0] : y < 0.4 ? dark[2] : ROOF_LIGHT;
      },
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 1.35, -HALF], half: [HALF, 1.2, 0.03] }),
        ...[-1, 1].map((side) => createSdfBox({ centre: [side * HALF, 0.75, 0], half: [0.025, 0.62, HALF] })),
      ]),
      paint: ({ position: [x, y, z] }) => {
        const shine = y - 1 - (x + z) * 0.7;
        return Math.abs(shine) < 0.13 || Math.abs(shine - 0.24) < 0.045 ? 0xe9fbff : glass[1];
      },
      spacing: 0.056,
    },
    {
      shape: createSdfBox({ centre: [0, SIGN.y, HALF + 0.12], half: [HALF - 0.05, 0.145, 0.04] }),
      paint: ({ position: [x, y] }) => (isOnLetter(x, y) ? signal.red : enamel[0]),
      spacing: 0.036,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 1.56, -0.4], half: [0.33, 0.4, 0.17] }),
        createSdfBox({ centre: [0, 1.04, -0.32], half: [0.46, 0.045, 0.28] }),
      ]),
      paint: ({ position: [x, y], normal }) => {
        if (y < 1.12) {
          return enamel[2];
        }
        return normal[2] > 0.6 ? paintPhone(x, y) : normal[1] > 0.6 ? phone[0] : phone[1];
      },
      spacing: 0.036,
    },
    {
      shape: joinSdfShapes([
        createSdfCapsule({ from: [-0.2, 1.42, -0.15], to: [-0.2, 1.76, -0.15], radius: 0.045 }),
        ...[1.4, 1.78].map((y) => createSdfBox({ centre: [-0.2, y, -0.17], half: [0.075, 0.06, 0.07] })),
      ]),
      paint: dark[1],
      spacing: 0.034,
    },
    ...(isSnowy
      ? [
          {
            shape: createSdfEllipsoid({ centre: [0, HEIGHT + 0.25, 0], radii: [HALF + 0.12, 0.2, HALF + 0.12] }),
            paint: enamel[0],
            spacing: 0.05,
          },
        ]
      : []),
  ];
}
