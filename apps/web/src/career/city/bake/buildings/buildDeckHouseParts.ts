import { cityTones } from "@/career/city/bake/cityTones";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { paintEggMark } from "@/career/journey/trail/bake/scenery/digital/paintEggMark";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const { toy, enamel, dark, signal, concrete } = digitalPalette;
const WALL = { plain: 0xffc84d, deep: 0xf0a030 } as const;
const HALF_CARD = { width: 0.78, height: 1.09 } as const;
const CARDS = [
  { x: -1.02, y: 2.6, z: -0.22, turn: 0.36, tone: toy[1], pale: 0xbcd8ff },
  { x: 1.02, y: 2.6, z: -0.22, turn: -0.36, tone: toy[3], pale: 0xc3f0cf },
  { x: 0, y: 2.95, z: 0.02, turn: 0, tone: toy[0], pale: 0xffd2c4 },
] as const;
const CRATES = [
  { x: -2.55, tone: toy[1], deep: 0x2b5cb0 },
  { x: 2.55, tone: toy[3], deep: 0x2f8f4c },
] as const;
const HOUSE = { half: [1.62, 1.02, 0.74], floor: 0.2 } as const;
const DOOR = { x: -0.86, half: 0.4, height: 1.32 } as const;
const WINDOW: TrailVector = [0.78, 1.28, 0.78];

type CardFace = { across: number; up: number; tone: number; pale: number };

function paintCard({ across, up, tone, pale }: CardFace): number {
  if (Math.abs(across) > HALF_CARD.width - 0.075 || Math.abs(up) > HALF_CARD.height - 0.075) {
    return enamel[0];
  }
  if (Math.hypot(across + 0.5, up - 0.8) < 0.15) {
    return enamel[0];
  }
  if (Math.abs(across) < 0.6 && up > -0.42 && up < 0.62) {
    return paintEggMark({ x: across, y: up - 0.1, height: 0.86, mark: tone }) ?? pale;
  }
  const isName = Math.abs(up + 0.62) < 0.07 && Math.abs(across) < 0.58;
  const isText = Math.abs(up + 0.83) < 0.035 && across > -0.58 && across < 0.3;
  return isName ? enamel[0] : isText ? pale : tone;
}

function buildCardParts(): SplatPart[] {
  return CARDS.map(({ x, y, z, turn, tone, pale }): SplatPart => {
    const card = createSdfBox({ centre: [x, y, z], half: [HALF_CARD.width, HALF_CARD.height, 0.06] });
    return {
      shape: turnSdfShape({ shape: card, axis: "z", angle: turn, pivot: [x, y, z] }),
      paint: ({ position, normal }) => {
        const offsetX = position[0] - x;
        const offsetY = position[1] - y;
        return normal[2] < 0.5
          ? enamel[0]
          : paintCard({
              across: offsetX * Math.cos(turn) + offsetY * Math.sin(turn),
              up: offsetY * Math.cos(turn) - offsetX * Math.sin(turn),
              tone,
              pale,
            });
      },
      spacing: 0.044,
    };
  });
}

function createTrims([width, height, depth]: TrailVector, floor: number, edge: number): SdfShape {
  return joinSdfShapes([
    ...[-1, 1].flatMap((sideX) =>
      [-1, 1].map((sideZ) =>
        createSdfBox({
          centre: [sideX * width, floor + height, sideZ * depth],
          half: [edge, height, edge],
        }),
      ),
    ),
    ...[-1, 1].map((side) =>
      createSdfBox({
        centre: [0, floor + height * 2, side * depth],
        half: [width + edge, edge, edge],
      }),
    ),
    ...[-1, 1].map((side) =>
      createSdfBox({
        centre: [side * width, floor + height * 2, 0],
        half: [edge, edge, depth + edge],
      }),
    ),
  ]);
}

function buildHouseParts(): SplatPart[] {
  const [width, height, depth] = HOUSE.half;
  const doorTop = HOUSE.floor + DOOR.height;
  return [
    {
      shape: createSdfBox({ centre: [0, HOUSE.floor + height, 0], half: [width, height, depth] }),
      paint: ({ position: [, y], normal }) =>
        normal[1] > 0.6 ? dark[2] : y < HOUSE.floor + 0.34 ? WALL.deep : WALL.plain,
      spacing: 0.054,
    },
    { shape: createTrims([width, height, depth], HOUSE.floor, 0.1), paint: enamel[0], spacing: 0.046 },
    {
      shape: turnSdfShape({
        shape: createSdfBox({ centre: [0, 2.72, -0.84], half: [width + 0.08, 0.52, 0.07], rounding: 0.05 }),
        axis: "x",
        angle: -0.42,
        pivot: [0, 2.2, -0.84],
      }),
      paint: ({ normal }) => (Math.abs(normal[2]) > 0.6 ? WALL.deep : enamel[0]),
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({
          centre: [DOOR.x, HOUSE.floor + DOOR.height / 2, depth],
          half: [DOOR.half + 0.1, DOOR.height / 2 + 0.1, 0.09],
        }),
        createSdfBox({ centre: WINDOW, half: [0.56, 0.46, 0.06] }),
        createSdfBox({ centre: [WINDOW[0], WINDOW[1] - 0.48, WINDOW[2] + 0.08], half: [0.64, 0.05, 0.14] }),
      ]),
      paint: enamel[0],
      spacing: 0.044,
    },
    {
      shape: createSdfBox({
        centre: [DOOR.x, HOUSE.floor + DOOR.height / 2, depth + 0.08],
        half: [DOOR.half, DOOR.height / 2, 0.05],
      }),
      paint: ({ position: [x, y] }) => {
        const plank = (x - DOOR.x) * 5;
        return Math.abs(plank - Math.round(plank)) < 0.09 || Math.abs(y - doorTop + 0.3) < 0.03
          ? propPalette.woodDark[0]
          : propPalette.wood[0];
      },
      spacing: 0.04,
    },
    {
      shape: createSdfSphere({ centre: [DOOR.x + 0.26, 0.82, depth + 0.16], radius: 0.06 }),
      paint: propPalette.gold[0],
      spacing: 0.03,
    },
    {
      shape: createSdfBox({ centre: [WINDOW[0], WINDOW[1], WINDOW[2] + 0.04], half: [0.46, 0.36, 0.05] }),
      paint: ({ position: [x, y] }) =>
        Math.abs(x - WINDOW[0]) < 0.035 || Math.abs(y - WINDOW[1]) < 0.035 ? enamel[0] : propPalette.lampGlass,
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: turnSdfShape({
        shape: createSdfBox({
          centre: [DOOR.x, doorTop + 0.28, depth + 0.28],
          half: [0.72, 0.05, 0.34],
        }),
        axis: "x",
        angle: 0.36,
        pivot: [DOOR.x, doorTop + 0.28, depth],
      }),
      paint: ({ position: [x] }) => (Math.floor((x - DOOR.x) / 0.24 + 40) % 2 === 0 ? signal.red : enamel[0]),
      spacing: 0.04,
    },
  ];
}

function buildCrateParts({ x, tone, deep }: (typeof CRATES)[number]): SplatPart[] {
  const half: TrailVector = [0.58, 0.46, 0.42];
  const z = 0.42;
  const packs = [-0.3, 0, 0.3];
  const place = (shape: SdfShape): SdfShape => ({
    measure: (atX, y, atZ) => shape.measure(atX - x, y, atZ - z),
    bounds: {
      low: [shape.bounds.low[0] + x, shape.bounds.low[1], shape.bounds.low[2] + z],
      high: [shape.bounds.high[0] + x, shape.bounds.high[1], shape.bounds.high[2] + z],
    },
  });
  return [
    {
      shape: place(createSdfBox({ centre: [0, HOUSE.floor + half[1], 0], half })),
      paint: ({ position: [atX, y], normal }) => {
        if (normal[1] > 0.6) {
          return dark[2];
        }
        const mark =
          normal[2] > 0.6
            ? paintEggMark({ x: atX - x, y: y - HOUSE.floor - half[1], height: 0.58, mark: tone })
            : undefined;
        return mark ?? (y < HOUSE.floor + 0.2 ? deep : tone);
      },
      spacing: 0.044,
    },
    { shape: place(createTrims(half, HOUSE.floor, 0.07)), paint: enamel[0], spacing: 0.044 },
    ...packs.map((offset, index): SplatPart => ({
      shape: turnSdfShape({
        shape: createSdfBox({
          centre: [x + offset, HOUSE.floor + 1.06, z - 0.02 + index * 0.05],
          half: [0.15, 0.3, 0.04],
        }),
        axis: "z",
        angle: offset * -0.5,
        pivot: [x + offset, HOUSE.floor + 0.8, z],
      }),
      paint: ({ position: [, y] }) =>
        Math.abs(y - HOUSE.floor - 1.27) < 0.045 ? enamel[0] : toy[(index + (x < 0 ? 2 : 0)) % toy.length]!,
      spacing: 0.036,
    })),
  ];
}

export function buildDeckHouseParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.03, 0.12], half: [3.35, 0.17, 1.32], rounding: 0.07 }),
        createSdfCylinder({ base: [DOOR.x, -0.1, 1.42], height: 0.2, radius: 0.72, rounding: 0.05 }),
      ]),
      paint: ({ position: [x, , z], normal }) => {
        const isSeam = Math.abs(x - Math.round(x)) < 0.022 || Math.abs(z - Math.round(z)) < 0.022;
        return normal[1] < 0.6 ? concrete[2] : isSeam ? cityTones.pad[1] : cityTones.pad[0];
      },
      spacing: 0.056,
    },
    ...buildHouseParts(),
    ...CRATES.flatMap(buildCrateParts),
    ...buildCardParts(),
  ];
}
