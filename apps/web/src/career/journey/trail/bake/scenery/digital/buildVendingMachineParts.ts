import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { paintEggMark } from "@/career/journey/trail/bake/scenery/digital/paintEggMark";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const HALF_WIDTH = 0.78;
const HEIGHT = 2.35;
const FRONT = 0.5;
const COLUMNS = 5;
const CAN = { half: 0.115, radius: 0.072 } as const;
const SHELVES = [1.95, 1.6, 1.25] as const;
const TRAY = { x: -0.14, y: 0.45, width: 0.46, height: 0.17 } as const;
const COIN = { x: 0.53, y: 0.62, width: 0.13, height: 0.3 } as const;
const { enamel, dark, toy, data } = digitalPalette;

type Params = { color: number; shade: number; isFrozen?: boolean };

export function buildVendingMachineParts({ color, shade, isFrozen = false }: Params): SplatPart[] {
  const cans = SHELVES.flatMap((y, row) =>
    Array.from({ length: COLUMNS }, (_, column) => ({
      at: [(column - (COLUMNS - 1) / 2) * 0.255, y - CAN.half, FRONT + 0.04] as TrailVector,
      tone: toy[(column + row * 2) % toy.length]!,
    })),
  );
  const shapes: SplatPart[] = [
    {
      shape: createSdfBox({ centre: [0, HEIGHT / 2 + 0.04, 0], half: [HALF_WIDTH, HEIGHT / 2 - 0.04, FRONT] }),
      paint: ({ position: [, y, z], normal }) => {
        if (normal[1] > 0.6) {
          return isFrozen ? enamel[0] : color;
        }
        if (Math.abs(normal[0]) > 0.6) {
          const mark = paintEggMark({ x: z, y: y - 1.45, height: 0.82, mark: color });
          return mark ?? (Math.abs(y - 0.72) < 0.045 || Math.abs(y - 0.58) < 0.025 ? enamel[1] : shade);
        }
        return normal[2] < -0.6 ? shade : color;
      },
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.06, 0], half: [HALF_WIDTH - 0.06, 0.1, FRONT - 0.06] }),
        createSdfBox({ centre: [TRAY.x, TRAY.y, FRONT], half: [TRAY.width, TRAY.height, 0.045] }),
      ]),
      paint: ({ position: [x, y], normal }) => {
        const isFlap = Math.abs(x - TRAY.x) < TRAY.width - 0.05 && Math.abs(y - TRAY.y) < TRAY.height - 0.05;
        return y < 0.2 || (normal[2] > 0.6 && isFlap) ? dark[1] : enamel[2];
      },
      spacing: 0.044,
    },
    {
      shape: createSdfBox({ centre: [COIN.x, COIN.y, FRONT], half: [COIN.width, COIN.height, 0.045] }),
      paint: ({ position: [x, y] }) => {
        const [across, up] = [x - COIN.x, y - COIN.y];
        if (Math.abs(across) < 0.08 && Math.abs(up - 0.18) < 0.05) {
          return data[2];
        }
        return Math.abs(across) < 0.016 && Math.abs(up) < 0.06
          ? dark[0]
          : Math.hypot(across, up + 0.17) < 0.045
            ? dark[2]
            : enamel[1];
      },
      spacing: 0.036,
    },
    {
      shape: createSdfBox({ centre: [0, 1.6, FRONT], half: [HALF_WIDTH - 0.08, 0.6, 0.03] }),
      paint: ({ position: [x, y] }) => {
        if (Math.abs(x) > HALF_WIDTH - 0.12 || Math.abs(y - 1.6) > 0.56) {
          return enamel[2];
        }
        const shelf = SHELVES.find((level) => Math.abs(y - level + 0.155) < 0.032);
        const column = x / 0.255;
        return shelf === undefined ? 0xf4fdff : Math.abs(column - Math.round(column)) < 0.17 ? data[2] : enamel[2];
      },
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    },
    ...toy.map((tone): SplatPart => ({
      shape: joinSdfShapes(
        cans
          .filter((can) => can.tone === tone)
          .map(({ at }) => createSdfCylinder({ base: at, height: CAN.half * 2, radius: CAN.radius })),
      ),
      paint: ({ position: [, y] }) =>
        SHELVES.some((level) => Math.abs(Math.abs(y - level) - CAN.half) < 0.026) ? enamel[2] : tone,
      spacing: 0.036,
      kind: SplatKind.GLOW.value,
    })),
  ];
  return isFrozen
    ? [
        ...shapes,
        {
          shape: joinSdfShapes([
            createSdfEllipsoid({ centre: [0, HEIGHT, 0], radii: [HALF_WIDTH + 0.1, 0.24, FRONT + 0.1] }),
            ...[-0.6, -0.34, 0.1, 0.5].map((x, index) =>
              createSdfCapsule({
                from: [x, HEIGHT, FRONT + 0.03],
                to: [x, HEIGHT - 0.3 - (index % 2) * 0.24, FRONT + 0.05],
                radius: 0.08,
                endRadius: 0.02,
              }),
            ),
          ]),
          paint: ({ position: [, y] }) => (y > HEIGHT - 0.1 ? enamel[0] : 0xa8dcf5),
          spacing: 0.042,
        },
      ]
    : shapes;
}
