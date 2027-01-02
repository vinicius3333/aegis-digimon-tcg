import { createGlobePainter } from "@/career/journey/trail/bake/scenery/digital/createGlobePainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { paintEggMark } from "@/career/journey/trail/bake/scenery/digital/paintEggMark";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const DOME: TrailVector = [0.7, 1.25, -0.3];
const RADIUS = 2.15;
const DISH: TrailVector = [0.9, 3.95, -0.4];
const TANK = { x: -2.25, z: 0.7, radius: 0.7 } as const;
const RIBS = 12;
const WINDOWS = [-0.95, 0.95];
const WINDOW_LEAN = 0.36;
const WINDOW_HEIGHT = 2.03;
const WINDOW_ASIDE = 1.65;
const { enamel, dark, matrix, signal, concrete } = digitalPalette;

function createPorthole(turn: number, radius: number, low: number, high: number): SdfShape {
  const flat = createSdfCylinder({ base: [DOME[0], low, DOME[2]], height: high - low, radius, rounding: 0.05 });
  const upright = turnSdfShape({ shape: flat, axis: "x", angle: Math.PI / 2 - WINDOW_LEAN, pivot: DOME });
  return turnSdfShape({ shape: upright, axis: "y", angle: turn, pivot: DOME });
}

function createDomeRibs(): SdfShape {
  const shell = createSdfEllipsoid({ centre: DOME, radii: [RADIUS + 0.05, 1.9, RADIUS + 0.05] });
  const slice = (Math.PI * 2) / RIBS;
  return {
    measure: (x, y, z) => {
      const across = Math.hypot(x - DOME[0], z - DOME[2]);
      const turn = Math.atan2(x - DOME[0], z - DOME[2]) - slice / 2;
      const aside = turn - Math.round(turn / slice) * slice;
      return Math.max(shell.measure(x, y, z), Math.abs(across * Math.sin(aside)) - 0.055, DOME[1] - y);
    },
    bounds: shell.bounds,
  };
}

function buildDomeParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [DOME[0], -0.3, DOME[2]], height: 1.6, radius: RADIUS }),
        createSdfEllipsoid({ centre: DOME, radii: [RADIUS, 1.85, RADIUS] }),
      ]),
      paint: enamel[0],
      spacing: 0.058,
    },
    { shape: createDomeRibs(), paint: enamel[2], spacing: 0.046 },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [DOME[0], -0.2, DOME[2]], height: 0.52, radius: RADIUS + 0.14, rounding: 0.06 }),
        createSdfCylinder({ base: [DOME[0], 2.96, DOME[2]], height: 0.26, radius: 0.6, topRadius: 0.44 }),
      ]),
      paint: dark[2],
      spacing: 0.054,
    },
    {
      shape: createSdfCylinder({ base: [DOME[0], 1.14, DOME[2]], height: 0.24, radius: RADIUS + 0.08, rounding: 0.05 }),
      paint: matrix[2],
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes(WINDOWS.map((turn) => createPorthole(turn, 0.48, DOME[1] + 1.7, DOME[1] + 2.16))),
      paint: dark[2],
      spacing: 0.046,
    },
    {
      shape: joinSdfShapes(WINDOWS.map((turn) => createPorthole(turn, 0.36, DOME[1] + 1.8, DOME[1] + 2.2))),
      paint: ({ position: [x, y] }) => {
        const side = DOME[0] + Math.sign(x - DOME[0]) * WINDOW_ASIDE;
        const slant = (x - side) * 0.6 + y - WINDOW_HEIGHT;
        return slant > 0.02 && slant < 0.17 ? 0xe6fff0 : slant > 0.24 && slant < 0.3 ? 0xe6fff0 : matrix[0];
      },
      spacing: 0.04,
      kind: SplatKind.GLOW.value,
    },
  ];
}

function buildDoorParts(): SplatPart[] {
  const [x] = DOME;
  const z = DOME[2] + RADIUS;
  return [
    {
      shape: carveSdfShape({
        body: joinSdfShapes([
          createSdfBox({ centre: [x, 0.75, z], half: [0.82, 0.9, 0.34], rounding: 0.08 }),
          createSdfBox({ centre: [x, 1.68, z + 0.08], half: [0.94, 0.09, 0.5], rounding: 0.05 }),
        ]),
        hole: createSdfBox({ centre: [x, 0.68, z + 0.6], half: [0.6, 0.78, 0.42] }),
      }),
      paint: matrix[2],
      spacing: 0.046,
    },
    {
      shape: carveSdfShape({
        body: createSdfBox({ centre: [x, 0.68, z + 0.14], half: [0.62, 0.8, 0.07] }),
        hole: createSdfBox({ centre: [x, 0.68, z + 0.24], half: [0.022, 0.9, 0.08] }),
      }),
      paint: ({ position: [atX, y] }) =>
        Math.abs(Math.abs(atX - x) - 0.3) < 0.15 && Math.abs(y - 1.02) < 0.16 ? matrix[0] : dark[2],
      spacing: 0.044,
    },
    {
      shape: createSdfBox({ centre: [x, 0.02, z + 0.62], half: [0.86, 0.11, 0.34] }),
      paint: concrete[1],
      spacing: 0.05,
    },
    {
      shape: createSdfSphere({ centre: [x, 1.86, z + 0.38], radius: 0.13 }),
      paint: createGlobePainter({ light: 0xffe9a8, plain: signal.amber, deep: 0xe58f1c }),
      spacing: 0.034,
      kind: SplatKind.GLOW.value,
    },
  ];
}

function paintLiquid({ position: [x, y, z] }: { position: TrailVector }): number {
  const across = x - TANK.x;
  const egg = z > TANK.z ? paintEggMark({ x: across, y: y - 1.42, height: 0.98, mark: matrix[2] }) : undefined;
  if (egg !== undefined) {
    return egg;
  }
  if (y > 2.3) {
    return matrix[1];
  }
  const isBubble = [
    [-0.42, 0.82, 0.07],
    [-0.36, 1.12, 0.045],
    [0.44, 1, 0.055],
    [0.4, 1.86, 0.08],
    [-0.4, 2, 0.055],
  ].some(([bubbleX, bubbleY, radius]) => Math.hypot(across - bubbleX!, y - bubbleY!) < radius!);
  return isBubble ? matrix[1] : y < 0.75 ? 0x3fdc7e : matrix[0];
}

function buildTankParts(): SplatPart[] {
  const { x, z, radius } = TANK;
  return [
    {
      shape: createSdfCylinder({ base: [x, 0.3, z], height: 2.3, radius }),
      paint: paintLiquid,
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [x, -0.2, z], height: 0.5, radius: 1, rounding: 0.06 }),
        createSdfCylinder({ base: [x, 0.26, z], height: 0.18, radius: 0.84 }),
        createSdfCylinder({ base: [x, 2.46, z], height: 0.18, radius: 0.84 }),
        createSdfCylinder({ base: [x, 2.6, z], height: 0.26, radius: 0.94, topRadius: 0.62, rounding: 0.05 }),
        ...[-1.9, -0.72, 0.72, 1.9, Math.PI].map((turn) =>
          createSdfCapsule({
            from: [x + Math.sin(turn) * 0.77, 0.3, z + Math.cos(turn) * 0.77],
            to: [x + Math.sin(turn) * 0.77, 2.55, z + Math.cos(turn) * 0.77],
            radius: 0.05,
          }),
        ),
      ]),
      paint: ({ normal }) => (normal[1] > 0.6 ? enamel[2] : dark[2]),
      spacing: 0.046,
    },
    {
      shape: createSdfPath({
        points: [
          [x, 2.8, z],
          [x + 0.3, 3.05, z - 0.1],
          [-1.15, 3, 0.1],
          [-0.55, 2.3, -0.25],
        ],
        radius: 0.13,
      }),
      paint: enamel[1],
      spacing: 0.046,
    },
    {
      shape: joinSdfShapes([
        createSdfSphere({ centre: [-1.15, 3, 0.1], radius: 0.19 }),
        createSdfSphere({ centre: [-0.66, 2.44, -0.2], radius: 0.24 }),
      ]),
      paint: matrix[2],
      spacing: 0.042,
    },
  ];
}

function buildDishParts(): SplatPart[] {
  const [x, y, z] = DISH;
  const bowl = carveSdfShape({
    body: createSdfEllipsoid({ centre: DISH, radii: [1, 0.46, 1] }),
    hole: joinSdfShapes([
      createSdfEllipsoid({ centre: [x, y + 0.14, z], radii: [0.9, 0.38, 0.9] }),
      createSdfBox({ centre: [x, y + 1, z], half: [2, 1, 2] }),
    ]),
  });
  const tilt = (shape: SdfShape) => turnSdfShape({ shape, axis: "x", angle: 0.75, pivot: DISH });
  const horn: TrailVector = [x, y + 0.52, z];
  return [
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [x, 2.9, z], height: 0.8, radius: 0.15, topRadius: 0.12 }),
        createSdfSphere({ centre: [x, 3.6, z], radius: 0.24 }),
      ]),
      paint: dark[2],
      spacing: 0.046,
    },
    { shape: tilt(bowl), paint: enamel[0], spacing: 0.046 },
    {
      shape: tilt(
        joinSdfShapes(
          [0, 2.1, 4.2].map((turn) =>
            createSdfCapsule({
              from: [x + Math.sin(turn) * 0.86, y - 0.02, z + Math.cos(turn) * 0.86],
              to: horn,
              radius: 0.035,
            }),
          ),
        ),
      ),
      paint: dark[2],
      spacing: 0.036,
    },
    {
      shape: tilt(createSdfSphere({ centre: horn, radius: 0.14 })),
      paint: createGlobePainter({ light: 0xff9d90, plain: signal.red, deep: 0xb42f37 }),
      spacing: 0.034,
      kind: SplatKind.GLOW.value,
    },
  ];
}

export function buildLaboratoryParts(): SplatPart[] {
  return [...buildDomeParts(), ...buildDoorParts(), ...buildTankParts(), ...buildDishParts()];
}
