import { HomeDesign } from "@/career/city/bake/buildings/HomeDesign";
import { cityTones } from "@/career/city/bake/cityTones";
import { buildDigiEggParts } from "@/career/journey/trail/bake/scenery/digital/buildDigiEggParts";
import { buildToyBlockParts } from "@/career/journey/trail/bake/scenery/digital/buildToyBlockParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const { enamel, dark, data, matrix, signal } = digitalPalette;
const CASE = { plain: 0xe5dcc6, vent: 0xb5a98d } as const;
const ROOF = [
  { base: 1.2, height: 0.56, radius: 1.95, topRadius: 1.36 },
  { base: 1.7, height: 0.56, radius: 1.5, topRadius: 0.88 },
  { base: 2.2, height: 0.56, radius: 1.02, topRadius: 0.3 },
] as const;

type HomeTone = { tone: number; deep: number };

type Params = { design: HomeDesign; tone: number; deep?: number };

function buildDoorParts([x, y, z]: TrailVector): SplatPart[] {
  const createDoor = (edge: number, depth: number) =>
    joinSdfShapes([
      createSdfBox({ centre: [x, y + 0.45, z], half: [0.4 + edge, 0.5, depth] }),
      createSdfEllipsoid({ centre: [x, y + 0.92, z], radii: [0.4 + edge, 0.4 + edge, depth] }),
    ]);
  return [
    { shape: createDoor(0.08, 0.09), paint: propPalette.woodDark[0], spacing: 0.048 },
    {
      shape: createDoor(0, 0.13),
      paint: ({ position }) => {
        const plank = (position[0] - x) / 0.2;
        if (Math.hypot(position[0] - x - 0.24, position[1] - y - 0.55) < 0.07) {
          return propPalette.gold[0];
        }
        return Math.abs(plank - Math.round(plank)) < 0.08 ? propPalette.woodDark[0] : propPalette.wood[1];
      },
      spacing: 0.044,
    },
  ];
}

function buildWindowParts([x, y, z]: TrailVector, facing = 0): SplatPart[] {
  const createPane = (radius: number, reach: number) =>
    turnSdfShape({
      shape: turnSdfShape({
        shape: createSdfCylinder({ base: [x, y - reach, z], height: reach * 2, radius }),
        axis: "x",
        angle: Math.PI / 2,
        pivot: [x, y, z],
      }),
      axis: "y",
      angle: facing,
      pivot: [x, y, z],
    });
  return [
    { shape: createPane(0.33, 0.1), paint: enamel[0], spacing: 0.044 },
    {
      shape: createPane(0.25, 0.13),
      paint: ({ position }) => {
        const across = (position[0] - x) * Math.cos(facing) - (position[2] - z) * Math.sin(facing);
        return Math.min(Math.abs(across), Math.abs(position[1] - y)) < 0.028 ? enamel[0] : propPalette.lampGlass;
      },
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    },
  ];
}

function buildHut({ tone, deep }: HomeTone): SplatPart[] {
  return [
    {
      shape: createSdfCylinder({ base: [0, -0.3, 0], height: 1.75, radius: 1.3 }),
      paint: ({ position: [x, y, z] }) => {
        const post = (Math.atan2(x, z) / Math.PI) * 5 + 0.5;
        if (y < 0.28) {
          return digitalPalette.concrete[1];
        }
        return Math.abs(post - Math.round(post)) < 0.07 ? propPalette.wood[1] : cityTones.plaster;
      },
      spacing: 0.056,
    },
    {
      shape: joinSdfShapes(
        ROOF.map(({ base, height, radius, topRadius }) =>
          createSdfCylinder({ base: [0, base, 0], height, radius, topRadius }),
        ),
      ),
      paint: ({ position: [x, y, z], normal }) => {
        if (normal[1] < -0.3) {
          return propPalette.woodDark[0];
        }
        const row = ROOF.filter(({ base }) => y >= base - 0.01).length - 1;
        const seam = (Math.atan2(x, z) / Math.PI) * (13 - row * 3) + row * 0.5;
        const isSeam = Math.abs(seam - Math.round(seam)) * (Math.PI / (13 - row * 3)) * Math.hypot(x, z) < 0.022;
        return isSeam || y < ROOF[Math.max(0, row)]!.base + 0.09 ? deep : tone;
      },
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, 2.72, 0], height: 0.16, radius: 0.24 }),
        createSdfSphere({ centre: [0, 3.02, 0], radius: 0.19 }),
      ]),
      paint: propPalette.gold[0],
      spacing: 0.044,
    },
    ...buildDoorParts([0, 0, 1.3]),
    ...buildWindowParts([0.86, 0.85, 0.98], 0.72),
    ...buildWindowParts([-0.86, 0.85, 0.98], -0.72),
  ];
}

function buildEgg({ tone }: HomeTone): SplatPart[] {
  return [
    ...buildDigiEggParts({ at: [0, 0, 0], height: 3, pattern: EggPattern.ZIGZAG.value, mark: tone }),
    {
      shape: createSdfCylinder({ base: [0, -0.2, 0], height: 0.42, radius: 1.2, topRadius: 1.05 }),
      paint: digitalPalette.concrete[1],
      spacing: 0.054,
    },
    ...buildDoorParts([0, 0.15, 1.05]),
    ...buildWindowParts([0.56, 1.72, 0.64], 0.72),
    ...buildWindowParts([-0.56, 1.72, 0.64], -0.72),
  ];
}

function buildBlocks({ tone }: HomeTone): SplatPart[] {
  return [
    ...buildToyBlockParts({ at: [-0.55, 0, 0], size: 1.5, turn: 0, tone }),
    ...buildToyBlockParts({ at: [0.85, 0, 0.1], size: 1.25, turn: -0.12, tone: tone + 1 }),
    ...buildToyBlockParts({ at: [-0.3, 1.46, -0.05], size: 1.2, turn: 0.22, tone: tone + 2 }),
    ...buildDoorParts([-0.55, 0, 0.8]),
    ...buildWindowParts([0.85, 0.6, 0.7]),
  ];
}

function buildMonitor({ tone, deep }: HomeTone): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 1.45, -0.05], half: [1.45, 1.1, 0.7], rounding: 0.14 }),
        createSdfBox({ centre: [0, 1.4, -0.85], half: [1.05, 0.8, 0.3], rounding: 0.1 }),
      ]),
      paint: ({ position: [x, y, z], normal }) => {
        const vent = y / 0.14;
        const isVent =
          Math.abs(normal[0]) > 0.7 && Math.abs(y - 1.6) < 0.36 && Math.abs(z + 0.1) < 0.36 && Math.abs(x) > 1.2;
        return isVent && Math.abs(vent - Math.round(vent)) < 0.24 ? CASE.vent : CASE.plain;
      },
      spacing: 0.056,
    },
    {
      shape: joinSdfShapes([-0.95, 0.95].map((x) => createSdfBox({ centre: [x, 0.14, 0], half: [0.26, 0.26, 0.6] }))),
      paint: dark[2],
      spacing: 0.054,
    },
    {
      shape: createSdfBox({ centre: [0, 1.66, 0.64], half: [1.26, 0.8, 0.07] }),
      paint: dark[0],
      spacing: 0.05,
    },
    {
      shape: createSdfBox({ centre: [0, 1.66, 0.7], half: [1.14, 0.68, 0.05] }),
      paint: ({ position: [x, y] }) => {
        const isEye = Math.abs(Math.abs(x) - 0.42) < 0.13 && Math.abs(y - 1.78) < 0.26;
        const isMouth = Math.abs(x) < 0.34 && Math.abs(y - 1.28) < 0.07;
        const line = y / 0.17;
        return isEye || isMouth ? data[1] : Math.abs(line - Math.round(line)) < 0.1 ? deep : tone;
      },
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: createSdfBox({ centre: [0, 0.6, 0.66], half: [1.26, 0.16, 0.05] }),
      paint: ({ position: [x, y] }) => {
        if (Math.hypot(x - 1.02, y - 0.6) < 0.07) {
          return matrix[0];
        }
        const slot = x / 0.15;
        return x > -1.12 && x < 0.1 && Math.abs(y - 0.6) < 0.08 && Math.abs(slot - Math.round(slot)) < 0.22
          ? dark[2]
          : CASE.vent;
      },
      spacing: 0.04,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, 2.5, 0], height: 0.16, radius: 0.3 }),
        ...[-1, 1].map((side) => createSdfCapsule({ from: [0, 2.6, 0], to: [side * 0.68, 3.4, 0], radius: 0.045 })),
      ]),
      paint: dark[2],
      spacing: 0.044,
    },
    {
      shape: joinSdfShapes([-1, 1].map((side) => createSdfSphere({ centre: [side * 0.68, 3.4, 0], radius: 0.13 }))),
      paint: signal.red,
      spacing: 0.04,
    },
  ];
}

export function buildHomeParts({ design, tone, deep = tone }: Params): SplatPart[] {
  const builders: Record<HomeDesign, (paint: HomeTone) => SplatPart[]> = {
    [HomeDesign.HUT.value]: buildHut,
    [HomeDesign.EGG.value]: buildEgg,
    [HomeDesign.BLOCKS.value]: buildBlocks,
    [HomeDesign.MONITOR.value]: buildMonitor,
  };
  return builders[design]({ tone, deep });
}
