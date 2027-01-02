import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { factorialTownBones } from "@/career/journey/trail/bake/scenery/factorialTown/factorialTownBones";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { createSdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const HALF_WIDTH = 5;
const HALF_DEPTH = 2.4;
const WALL = 4.3;
const SAW = 2.5;
const SAW_RISE = 1.5;
const PLATE = { lift: 0.05, half: 0.12, over: 0.16 } as const;
const COURSE = 0.48;
const STRIPE = 1.25;

export const factoryShape = {
  fan: [2.95, 2.55, HALF_DEPTH + 0.26] as TrailVector,
  stacks: [
    [-3.4, 9.6, -1],
    [-0.6, 11.4, -1.2],
    [2.2, 10.2, -1],
  ] as readonly TrailVector[],
} as const;

function paintBrick({ position: [, y] }: SurfacePoint): number {
  if (y < 0.5) {
    return factorialPalette.concrete[1];
  }
  const course = Math.floor(y / COURSE);
  return y / COURSE - course < 0.14 ? factorialPalette.brick[2] : factorialPalette.brick[0];
}

function measureSlope(from: number, x: number, y: number): number {
  return ((y - WALL) * SAW + (x - from - SAW) * SAW_RISE) / Math.hypot(SAW, SAW_RISE);
}

function createGable(from: number): SdfShape {
  return {
    measure: (x, y, z) =>
      Math.max(measureSlope(from, x, y), from - x, x - from - SAW, WALL - 0.3 - y, Math.abs(z) - HALF_DEPTH),
    bounds: { low: [from, WALL - 0.3, -HALF_DEPTH], high: [from + SAW, WALL + SAW_RISE, HALF_DEPTH] },
  };
}

function createRoofPlate(from: number): SdfShape {
  return {
    measure: (x, y, z) =>
      Math.max(
        Math.abs(measureSlope(from, x, y) - PLATE.lift) - PLATE.half,
        from - PLATE.over - x,
        x - from - SAW,
        Math.abs(z) - HALF_DEPTH - PLATE.over,
      ),
    bounds: {
      low: [from - PLATE.over, WALL - 0.2, -HALF_DEPTH - PLATE.over],
      high: [from + SAW, WALL + SAW_RISE + 0.4, HALF_DEPTH + PLATE.over],
    },
  };
}

export function buildFactoryParts(): SplatPart[] {
  const { fan, stacks } = factoryShape;
  const teeth = Array.from({ length: (HALF_WIDTH * 2) / SAW }, (_, index) => index * SAW - HALF_WIDTH);
  const windows = [-3.9, -2.75].flatMap((x) =>
    [1.7, 3].map((y) => createSdfBox({ centre: [x, y, HALF_DEPTH + 0.02], half: [0.4, 0.45, 0.07] })),
  );
  return [
    {
      shape: createSdfBox({
        centre: [0, WALL / 2 - 0.1, 0],
        half: [HALF_WIDTH, WALL / 2 + 0.1, HALF_DEPTH],
      }),
      paint: paintBrick,
      spacing: 0.075,
    },
    { shape: joinSdfShapes(teeth.map(createGable)), paint: paintBrick, spacing: 0.075 },
    {
      shape: joinSdfShapes(teeth.map(createRoofPlate)),
      paint: ({ position: [x], normal }) => {
        const seam = x * 1.6;
        return normal[1] > 0.4 && Math.abs(seam - Math.round(seam)) < 0.07
          ? factorialPalette.soot
          : factorialPalette.roof[0];
      },
      spacing: 0.075,
    },
    {
      shape: joinSdfShapes(
        teeth.map((from) =>
          createSdfBox({
            centre: [from - 0.02, WALL + SAW_RISE * 0.52, 0],
            half: [0.07, SAW_RISE * 0.34, HALF_DEPTH - 0.24],
          }),
        ),
      ),
      paint: ({ position: [, y, z] }) =>
        Math.abs(z / 0.72 - Math.round(z / 0.72)) < 0.07 || Math.abs(y - WALL - SAW_RISE * 0.52) < 0.035
          ? factorialPalette.roof[1]
          : factorialPalette.glass[0],
      spacing: 0.055,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes(
        stacks.map(([x, , z]) => createSdfCylinder({ base: [x, WALL - 0.4, z], height: 1.75, radius: 0.96 })),
      ),
      paint: ({ position: [, y] }) => (y > WALL + 1.18 ? factorialPalette.concrete[0] : factorialPalette.concrete[2]),
      spacing: 0.06,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, WALL + 0.02, HALF_DEPTH + 0.05], half: [HALF_WIDTH + 0.12, 0.16, 0.16] }),
        createSdfBox({ centre: [-0.4, 1.35, HALF_DEPTH + 0.02], half: [1.35, 1.45, 0.12] }),
        ...windows.map(({ bounds: { low, high } }) =>
          createSdfBox({
            centre: [(low[0] + high[0]) / 2, low[1] - 0.06, HALF_DEPTH + 0.08],
            half: [0.52, 0.06, 0.12],
          }),
        ),
      ]),
      paint: factorialPalette.concrete[0],
      spacing: 0.05,
    },
    {
      shape: createSdfBox({ centre: [-0.4, 1.2, HALF_DEPTH + 0.12], half: [1.1, 1.25, 0.08] }),
      paint: ({ position: [x, y] }) => {
        if (y < 0.42) {
          const stripe = (x + y) * 1.7;
          return stripe - Math.floor(stripe) < 0.5 ? propPalette.yellow[0] : propPalette.hazard;
        }
        return y * 3.2 - Math.floor(y * 3.2) < 0.2 ? factorialPalette.wall[2] : factorialPalette.wall[0];
      },
      spacing: 0.048,
    },
    {
      shape: joinSdfShapes(windows),
      paint: ({ position: [x, y] }) =>
        Math.abs(x * 2.6 - Math.round(x * 2.6)) < 0.12 || Math.abs(y * 2.2 - Math.round(y * 2.2)) < 0.1
          ? factorialPalette.glass[1]
          : factorialPalette.glass[0],
      spacing: 0.048,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: createSdfBox({ centre: [fan[0], fan[1], HALF_DEPTH], half: [1.35, 1.25, 0.1] }),
      paint: ({ position: [x, y] }) =>
        Math.hypot(x - fan[0], y - fan[1]) < 1.08 ? factorialPalette.soot : factorialPalette.concrete[0],
      spacing: 0.05,
    },
    {
      shape: shiftSdfShape({
        shape: createSdfWheel({ radius: 1.2, width: 0.46, rim: 0.15, hub: -1, spokes: 1, spokeWidth: -1 }),
        by: [fan[0], fan[1], fan[2] - 0.05],
      }),
      paint: factorialPalette.wall[2],
      spacing: 0.05,
    },
    {
      shape: shiftSdfShape({
        shape: createSdfWheel({ radius: 0.98, width: 0.1, rim: 0.09, hub: 0.24, spokes: 5, spokeWidth: 0.34 }),
        by: fan,
      }),
      paint: ({ position: [x, y] }) =>
        Math.hypot(x - fan[0], y - fan[1]) < 0.24 ? propPalette.yellow[0] : propPalette.steel[1],
      spacing: 0.042,
      bone: factorialTownBones.fan,
    },
    ...stacks.flatMap(([x, height, z]): SplatPart[] => [
      {
        shape: joinSdfShapes([
          createSdfCylinder({ base: [x, WALL + 0.6, z], height: height - WALL - 0.6, radius: 0.78, topRadius: 0.56 }),
          createSdfCylinder({ base: [x, height - 0.3, z], height: 0.36, radius: 0.7 }),
        ]),
        paint: ({ position: [, y], normal }) => {
          if (normal[1] > 0.7 || y > height - 0.32) {
            return factorialPalette.soot;
          }
          const band = Math.floor((height - y) / STRIPE);
          return band < 5 && band % 2 === 0 ? factorialPalette.stripe[0] : factorialPalette.stripe[1];
        },
        spacing: 0.065,
      },
      {
        shape: createSdfSphere({ centre: [x + 0.6, height - 0.1, z + 0.45], radius: 0.13 }),
        paint: factorialPalette.alarm,
        spacing: 0.04,
        kind: SplatKind.BLINK.value,
        phase: x,
      },
    ]),
  ];
}
