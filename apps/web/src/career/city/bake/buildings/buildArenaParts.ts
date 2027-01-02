import { cityTones } from "@/career/city/bake/cityTones";
import { buildFlagParts } from "@/career/journey/trail/bake/scenery/buildFlagParts";
import { createGlobePainter } from "@/career/journey/trail/bake/scenery/digital/createGlobePainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { paintEggMark } from "@/career/journey/trail/bake/scenery/digital/paintEggMark";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const WALL = { outside: 3.02, inside: 2.72, top: 1.02 } as const;
const FLOOR_RADIUS = 2.35;
const DOORWAY = 1.15;
const RIBS = 16;
const SCREEN = 2.75;
const { signal, enamel, concrete, dark, data } = digitalPalette;
const TEAMS = [
  { side: -1, strong: signal.red, deep: 0xb42f37, globe: { light: 0xffb3a4, plain: 0xff8a7a, deep: 0xe45f58 } },
  { side: 1, strong: signal.blue, deep: 0x2457ad, globe: { light: 0xbfe0ff, plain: 0x8fc0ff, deep: 0x5b94ea } },
] as const;
const DEPTHS = [-0.55, 0.75].map((depth) => depth * FLOOR_RADIUS);

type RingParams = { low: number; high: number; outside: number; inside: number; rounding?: number };

function createOpenRing({ low, high, outside, inside, rounding = 0 }: RingParams): SdfShape {
  return carveSdfShape({
    body: createSdfCylinder({ base: [0, low, 0], height: high - low, radius: outside, rounding }),
    hole: joinSdfShapes([
      createSdfCylinder({ base: [0, low - 1, 0], height: high - low + 2, radius: inside }),
      createSdfBox({ centre: [0, 2.1, 2.8], half: [DOORWAY, 4, 1.6] }),
    ]),
  });
}

function buildWallParts(): SplatPart[] {
  const ribs = Array.from({ length: RIBS }, (_, index) => ((index + 0.5) / RIBS) * Math.PI * 2)
    .filter((turn) => Math.sin(turn) ** 2 > 0.2 || Math.cos(turn) < 0)
    .map((turn) =>
      turnSdfShape({
        shape: createSdfBox({ centre: [0, 0.55, WALL.outside], half: [0.1, 0.42, 0.09] }),
        axis: "y",
        angle: turn,
        pivot: [0, 0, 0],
      }),
    );
  return [
    {
      shape: createOpenRing({ low: -0.2, high: WALL.top, outside: WALL.outside, inside: WALL.inside }),
      paint: enamel[1],
      spacing: 0.058,
    },
    {
      shape: createOpenRing({ low: -0.2, high: 0.2, outside: 3.2, inside: 2.9, rounding: 0.05 }),
      paint: dark[2],
      spacing: 0.056,
    },
    {
      shape: createOpenRing({ low: 0.94, high: 1.14, outside: 3.17, inside: 2.56, rounding: 0.06 }),
      paint: signal.amber,
      spacing: 0.05,
    },
    { shape: joinSdfShapes(ribs), paint: concrete[2], spacing: 0.05 },
    {
      shape: createOpenRing({ low: -0.2, high: 0.6, outside: 2.8, inside: FLOOR_RADIUS }),
      paint: ({ normal }) => (normal[1] > 0.6 ? concrete[0] : enamel[2]),
      spacing: 0.056,
    },
    ...TEAMS.map(({ side, strong }): SplatPart => ({
      shape: carveSdfShape({
        body: createOpenRing({ low: 0.16, high: 0.98, outside: WALL.outside + 0.04, inside: 2.9 }),
        hole: createSdfBox({ centre: [side * -2, 1, 0], half: [2.03, 3, 5] }),
      }),
      paint: strong,
      spacing: 0.05,
    })),
  ];
}

function buildGateParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes(
        [-1, 1].map((side) => createSdfBox({ centre: [side * (DOORWAY + 0.12), 0.5, 2.72], half: [0.2, 0.76, 0.32] })),
      ),
      paint: dark[2],
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes(
        [-1, 1].map((side) => createSdfBox({ centre: [side * (DOORWAY + 0.12), 1.3, 2.72], half: [0.26, 0.07, 0.38] })),
      ),
      paint: signal.amber,
      spacing: 0.046,
    },
    {
      shape: createSdfBox({ centre: [0, 0, 2.78], half: [DOORWAY, 0.1, 0.42] }),
      paint: ({ position: [x], normal }) =>
        normal[1] > 0.6 && Math.abs(Math.abs(x) - 0.92) < 0.06 ? signal.amber : concrete[1],
      spacing: 0.05,
    },
  ];
}

function paintFloor(x: number, z: number): number {
  const reach = Math.hypot(x, z);
  if (Math.abs(reach - 0.76) < 0.05 || Math.abs(reach - 2.02) < 0.05 || (Math.abs(x) < 0.05 && reach > 0.76)) {
    return cityTones.chalk;
  }
  if (reach < 0.76) {
    return Math.abs(reach - 0.52) < 0.035 ? data[2] : dark[2];
  }
  const team = TEAMS[x < 0 ? 0 : 1];
  return reach > 2.02 ? team.deep : x < 0 ? 0xd4534c : 0x4a7dd4;
}

function buildPylonParts(): SplatPart[] {
  const spots = TEAMS.flatMap((team) => DEPTHS.map((z) => ({ x: team.side * FLOOR_RADIUS, z })));
  return [
    {
      shape: joinSdfShapes(
        spots.flatMap(({ x, z }) => [
          createSdfCylinder({ base: [x, 1.08, z], height: 0.24, radius: 0.25, topRadius: 0.21 }),
          createSdfCylinder({ base: [x, 1.1, z], height: 0.8, radius: 0.16, topRadius: 0.13 }),
        ]),
      ),
      paint: ({ normal }) => (normal[1] > 0.6 ? concrete[2] : dark[2]),
      spacing: 0.046,
    },
    {
      shape: joinSdfShapes(
        spots.flatMap(({ x, z }) => [
          createSdfCylinder({ base: [x, 1.8, z], height: 0.14, radius: 0.14, topRadius: 0.25 }),
          createSdfCylinder({ base: [x, 1.5, z], height: 0.09, radius: 0.18 }),
        ]),
      ),
      paint: signal.amber,
      spacing: 0.04,
    },
    ...TEAMS.map(({ side, globe }): SplatPart => ({
      shape: joinSdfShapes(DEPTHS.map((z) => createSdfSphere({ centre: [side * FLOOR_RADIUS, 2.2, z], radius: 0.29 }))),
      paint: createGlobePainter(globe),
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    })),
  ];
}

function paintScreen(x: number, y: number): number {
  const up = y - SCREEN;
  const bolt = x + up * 0.5 + (up > 0.06 ? -0.09 : up < -0.06 ? 0.09 : (-up / 0.06) * 0.09);
  if (Math.abs(bolt) < 0.075) {
    return enamel[0];
  }
  const team = TEAMS[bolt < 0 ? 0 : 1];
  const egg = paintEggMark({ x: x - team.side * 0.88, y: up, height: 0.88, mark: team.strong });
  const isScanLine = Math.abs(y * 7 - Math.round(y * 7)) < 0.09;
  return egg ?? (isScanLine ? team.deep : team.strong);
}

function buildScreenParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        ...[-1.2, 1.2].flatMap((x) => [
          createSdfBox({ centre: [x, 1.3, -2.76], half: [0.11, 1.3, 0.11] }),
          createSdfBox({ centre: [x, 0.08, -2.96], half: [0.24, 0.2, 0.4] }),
        ]),
        createSdfBox({ centre: [0, 1.62, -2.76], half: [1.2, 0.06, 0.06] }),
        createSdfBox({ centre: [0, SCREEN, -2.74], half: [1.8, 0.9, 0.17], rounding: 0.07 }),
      ]),
      paint: dark[2],
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, SCREEN + 0.98, -2.66], half: [1.92, 0.08, 0.34] }),
        ...[-1, 1].map((side) => createSdfBox({ centre: [side * 1.92, SCREEN, -2.7], half: [0.13, 0.62, 0.16] })),
      ]),
      paint: signal.amber,
      spacing: 0.05,
    },
    {
      shape: createSdfBox({ centre: [0, SCREEN, -2.48], half: [1.62, 0.72, 0.05] }),
      paint: ({ position: [x, y] }) => paintScreen(x, y),
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
  ];
}

export function buildArenaParts(): SplatPart[] {
  return [
    ...buildWallParts(),
    ...buildGateParts(),
    {
      shape: createSdfCylinder({ base: [0, -0.1, 0], height: 0.24, radius: FLOOR_RADIUS + 0.04 }),
      paint: ({ position: [x, , z] }) => paintFloor(x, z),
      spacing: 0.056,
    },
    ...buildPylonParts(),
    ...buildScreenParts(),
    ...buildFlagParts({ at: [-2.4, 0, -2], height: 3.4, length: 1.1 }),
    ...buildFlagParts({ at: [2.4, 0, -2], height: 3.4, length: 1.1 }),
  ];
}
