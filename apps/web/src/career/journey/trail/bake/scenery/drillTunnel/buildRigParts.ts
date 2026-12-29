import { createTonePainter } from "@/career/journey/trail/bake/scenery/createTonePainter";
import { drillTunnelBones } from "@/career/journey/trail/bake/scenery/drillTunnel/drillTunnelBones";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const MAST_X = -1.95;
const MAST_FOOT = 2.7;
const MAST_TOP = 6.6;
const HOSE: readonly TrailVector[] = [
  [-1.6, 6.2, 0.4],
  [-0.9, 5.7, 0.55],
  [-0.35, 4.8, 0.6],
  [0, 3.8, 0.6],
  [0.45, 3.05, 0.55],
  [0.95, 2.55, 0.5],
];
const AUGER_FOOT = -0.3;
const AUGER_HEIGHT = 3;
const AUGER_TURNS = 3.5;

function paintYellow({ position, normal }: SurfacePoint): number {
  const [x, y] = position;
  const panel = x * 1.4;
  const isSeam = Math.abs(panel - Math.round(panel)) < 0.035;
  const isRivet = Math.hypot(Math.abs(panel - Math.round(panel)) / 1.4 - 0.09, ((y * 2.6) % 1) / 2.6 - 0.19) < 0.035;
  return normal[1] < -0.4 || isSeam || isRivet ? propPalette.yellow[2] : propPalette.yellow[0];
}

function paintCab(point: SurfacePoint): number {
  const { position, normal } = point;
  const [x, y] = position;
  const isVent = x > 1.95 && y > 1.65 && y < 2.3 && normal[2] > 0.6;
  if (isVent && (y * 9) % 1 < 0.5) {
    return propPalette.hazard;
  }
  const isSkirt = y < 1.56 && normal[2] > 0.6;
  if (isSkirt) {
    return ((x + y) * 2.6 + 20) % 1 < 0.5 ? propPalette.hazard : propPalette.yellow[1];
  }
  return paintYellow(point);
}

function getAugerPhase([x, y, z]: TrailVector): number {
  const turn = Math.atan2(z, x - MAST_X) / (Math.PI * 2);
  const wound = ((y - AUGER_FOOT) / AUGER_HEIGHT) * AUGER_TURNS - turn;
  return wound - Math.floor(wound);
}

function createAuger(): SdfShape {
  const core = createSdfCylinder({
    base: [MAST_X, AUGER_FOOT, 0],
    height: AUGER_HEIGHT,
    radius: 0.14,
    topRadius: 0.8,
  });
  return {
    measure: (x, y, z) => {
      const groove = Math.sin(getAugerPhase([x, y, z]) * Math.PI);
      return (core.measure(x, y, z) + 0.12 * (1 - groove)) * 0.7;
    },
    bounds: core.bounds,
  };
}

function paintAuger({ position }: SurfacePoint): number {
  const across = getAugerPhase(position);
  if (across < 0.2 || across > 0.86) {
    return propPalette.iron[2];
  }
  return across > 0.55 ? propPalette.steel[1] : propPalette.steel[0];
}

type CornerParams = { level: number; sideX: number; sideZ: number };

function getMastCorner({ level, sideX, sideZ }: CornerParams): TrailVector {
  const rise = (level - MAST_FOOT) / (MAST_TOP - MAST_FOOT);
  const spread = 0.72 - 0.34 * rise;
  return [MAST_X + sideX * spread, level, sideZ * spread * 0.8];
}

function buildMastShapes(): SdfShape[] {
  const sides = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ] as const;
  const shapes: SdfShape[] = sides.map(([sideX, sideZ]) =>
    createSdfCapsule({
      from: getMastCorner({ level: MAST_FOOT, sideX, sideZ }),
      to: getMastCorner({ level: MAST_TOP, sideX, sideZ }),
      radius: 0.13,
    }),
  );
  for (let level = MAST_FOOT; level < MAST_TOP - 0.2; level += 0.78) {
    sides.forEach(([sideX, sideZ], index) => {
      const [nextX, nextZ] = sides[(index + 1) % sides.length]!;
      shapes.push(
        createSdfCapsule({
          from: getMastCorner({ level, sideX, sideZ }),
          to: getMastCorner({ level, sideX: nextX, sideZ: nextZ }),
          radius: 0.085,
        }),
        createSdfCapsule({
          from: getMastCorner({ level, sideX, sideZ }),
          to: getMastCorner({ level: level + 0.78, sideX: nextX, sideZ: nextZ }),
          radius: 0.06,
        }),
      );
    });
  }
  return shapes;
}

export function buildRigParts(): SplatPart[] {
  const wheels = [-0.95, 0.95].flatMap((z) =>
    [-0.8, -0.1, 0.6, 1.3, 2].map((x) =>
      turnSdfShape({
        shape: createSdfCylinder({ base: [x, 0.36, z], height: 0.24, radius: 0.27 }),
        axis: "x",
        angle: Math.PI / 2,
        pivot: [x, 0.48, z],
      }),
    ),
  );
  return [
    {
      shape: joinSdfShapes(
        [-0.85, 0.85].map((z) =>
          createSdfBox({ centre: [0.6, 0.5, z], half: [1.9, 0.5, 0.38], rounding: 0.42 * 0.88 }),
        ),
      ),
      paint: ({ position, normal }) => {
        const cleat = position[0] * 3.2 - Math.floor(position[0] * 3.2) < 0.3;
        if (Math.abs(normal[2]) > 0.7) {
          return propPalette.tyre[1];
        }
        return cleat ? propPalette.tyre[2] : propPalette.tyre[0];
      },
      spacing: 0.045,
    },
    { shape: joinSdfShapes(wheels), paint: propPalette.tyre[2], spacing: 0.045 },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0.4, 1.2, 0], half: [1.9, 0.2, 0.85] }),
        createSdfBox({ centre: [-0.7, 2.1, 0], half: [0.85, 0.16, 0.5] }),
        createSdfBox({ centre: [-0.35, 1.65, 0], half: [0.3, 0.5, 0.45] }),
        createSdfBox({ centre: [1.35, 1.95, 0], half: [1.15, 0.62, 0.92], rounding: 0.1 }),
        createSdfBox({ centre: [1.7, 2.72, 0.05], half: [0.7, 0.22, 0.62] }),
      ]),
      paint: paintCab,
      spacing: 0.042,
    },
    {
      shape: joinSdfShapes([0.98, 1.62].map((x) => createSdfBox({ centre: [x, 2.08, 0.9], half: [0.31, 0.3, 0.05] }))),
      paint: propPalette.hazard,
      spacing: 0.042,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0.98, 2.08, 0.92], half: [0.23, 0.22, 0.07] }),
        createSdfBox({ centre: [1.62, 2.08, 0.92], half: [0.23, 0.22, 0.07] }),
        createSdfBox({ centre: [0.2, 2.02, 0.3], half: [0.05, 0.2, 0.3] }),
      ]),
      paint: propPalette.lampCore,
      spacing: 0.045,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [2.2, 2.5, -0.45], height: 0.95, radius: 0.12 }),
        createSdfBox({ centre: [2.44, 1.9, 0.2], half: [0.09, 0.34, 0.5] }),
        createSdfCapsule({ from: [MAST_X + 0.3, MAST_TOP - 0.1, 0.2], to: [0.75, 2.5, 0.35], radius: 0.075 }),
        createSdfCapsule({ from: [MAST_X + 0.3, MAST_TOP - 0.1, -0.2], to: [0.75, 2.5, -0.35], radius: 0.075 }),
        ...HOSE.slice(1).map((to, index) => createSdfCapsule({ from: HOSE[index]!, to, radius: 0.06 })),
      ]),
      paint: createTonePainter({ tones: propPalette.tyre, frequency: 2 }),
      spacing: 0.045,
    },
    { shape: joinSdfShapes(buildMastShapes()), paint: paintYellow, spacing: 0.045 },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [MAST_X, MAST_TOP + 0.12, 0], half: [0.52, 0.2, 0.42] }),
        createSdfCylinder({ base: [MAST_X, MAST_TOP + 0.3, 0], height: 0.24, radius: 0.26 }),
      ]),
      paint: propPalette.tyre[0],
      spacing: 0.045,
    },
    {
      shape: createSdfBox({ centre: [MAST_X, 2.85, 0], half: [0.78, 0.26, 0.66] }),
      paint: paintYellow,
      spacing: 0.045,
    },
    {
      shape: createAuger(),
      paint: paintAuger,
      spacing: 0.042,
      bone: drillTunnelBones.auger,
    },
  ];
}
