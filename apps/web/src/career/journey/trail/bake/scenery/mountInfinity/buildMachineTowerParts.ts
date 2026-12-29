import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { createCollarShape } from "@/career/journey/trail/bake/scenery/digital/createCollarShape";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { infinityPalette } from "@/career/journey/trail/bake/scenery/mountInfinity/infinityPalette";
import { mountInfinityBones } from "@/career/journey/trail/bake/scenery/mountInfinity/mountInfinityBones";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SplatPainter, SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const PEAK = 2.7;
const TIERS = [
  { base: PEAK - 0.4, height: 2.5, radius: 1.5, top: 1.3 },
  { base: PEAK + 2, height: 1.6, radius: 1.05, top: 0.9 },
  { base: PEAK + 3.5, height: 1.3, radius: 0.72, top: 0.56 },
] as const;
const MOUND = [
  { base: -0.6, height: 1.5, radius: 3.6, top: 3.2 },
  { base: 0.5, height: 1.4, radius: 2.8, top: 2.4 },
  { base: 1.4, height: PEAK - 1.4, radius: 2.15, top: 1.9 },
] as const;
const TOP = PEAK + 4.8;
const PODS = [-1.1, -0.25, 0.75, 2.2] as const;
const ROOTS = [
  [-3.6, 2.2],
  [-1.2, 3.7],
  [1.5, 3.6],
  [3.6, 2],
] as const;

const COLLARS = [0.3, 0.7] as const;

type Params = { paintRock: SplatPainter };

export const machineTowerShape = { radar: [0, TOP + 0.55, 0] as TrailVector } as const;

function paintPlates({ position: [x, y, z], normal }: SurfacePoint): number {
  if (normal[1] > 0.95 || TIERS.some(({ base, height }) => Math.abs(y - base - height - 0.1) < 0.03)) {
    return infinityPalette.metal[2];
  }
  const pane = (Math.atan2(x, z) / (Math.PI * 2)) * 14;
  if (Math.abs(pane - Math.round(pane)) < 0.05 || Math.abs(y / 0.62 - Math.round(y / 0.62)) < 0.05) {
    return infinityPalette.metal[3];
  }
  return getSplatNoise({ x: Math.floor(pane + 40), y: Math.floor(y / 0.62), z: 5 }) > 0.6
    ? infinityPalette.metal[1]
    : infinityPalette.metal[0];
}

export function buildMachineTowerParts({ paintRock }: Params): SplatPart[] {
  const { radar } = machineTowerShape;
  const roots = ROOTS.map(([x, z]): TrailVector[] => [
    [x * 0.36, PEAK + 0.7, z * 0.36],
    [x * 0.62, PEAK + 0.25, z * 0.62],
    [x * 0.86, PEAK * 0.45, z * 0.86],
    [x * 1.15, 0.05, z * 1.15],
    [x * 1.4, 0.02, z * 1.3],
  ]);
  return [
    {
      shape: roughenSdfShape({
        shape: joinSdfShapes(
          MOUND.map(({ base, height, radius, top }) =>
            createSdfCylinder({ base: [0, base, 0], height, radius, topRadius: top }),
          ),
        ),
        depth: 0.06,
        frequency: 0.8,
      }),
      paint: paintRock,
      spacing: 0.075,
    },
    {
      shape: joinSdfShapes([
        ...TIERS.flatMap(({ base, height, radius, top }) => [
          createSdfCylinder({ base: [0, base, 0], height, radius, topRadius: top }),
          createSdfCylinder({ base: [0, base + height - 0.14, 0], height: 0.24, radius: top + 0.2 }),
        ]),
        ...PODS.map((turn, index) =>
          createSdfCylinder({
            base: [Math.sin(turn) * 1.42, PEAK + 0.5 + (index % 2) * 0.5, Math.cos(turn) * 1.42],
            height: 0.95,
            radius: 0.3,
          }),
        ),
      ]),
      paint: paintPlates,
      spacing: 0.055,
    },
    {
      shape: joinSdfShapes(
        TIERS.flatMap(({ base, height, radius, top }) =>
          [0.32, 0.74].map((rise) =>
            createSdfCylinder({
              base: [0, base + height * rise, 0],
              height: 0.17,
              radius: radius + (top - radius) * rise + 0.045,
            }),
          ),
        ),
      ),
      paint: ({ position: [x, , z] }) => {
        const pane = (Math.atan2(x, z) / (Math.PI * 2)) * 22;
        return Math.abs(pane - Math.round(pane)) < 0.16 ? infinityPalette.rune[2] : infinityPalette.rune[0];
      },
      spacing: 0.048,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes(roots.map((points) => createSdfPath({ points, radius: 0.15 }))),
      paint: ({ normal }) => (normal[1] > 0.5 ? infinityPalette.metal[1] : infinityPalette.metal[3]),
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes(
        roots.flatMap((points) =>
          points.slice(1).flatMap((towards, index) =>
            COLLARS.map((share) => {
              const from = points[index]!;
              const [x, y, z] = towards.map((value, axis) => from[axis]! + (value - from[axis]!) * share);
              return createCollarShape({ centre: [x!, y!, z!], towards, radius: 0.2, half: 0.07 });
            }),
          ),
        ),
      ),
      paint: infinityPalette.rune[0],
      spacing: 0.045,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, TOP, 0], height: 1.3, radius: 0.09 }),
        createSdfBox({ centre: radar, half: [0.95, 0.24, 0.08] }),
      ]),
      paint: infinityPalette.metal[2],
      spacing: 0.046,
      bone: mountInfinityBones.radar,
    },
    {
      shape: createSdfSphere({ centre: [0, TOP + 1.4, 0], radius: 0.17 }),
      paint: digitalPalette.signal.red,
      spacing: 0.04,
      kind: SplatKind.BLINK.value,
    },
  ];
}
