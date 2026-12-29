import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { createCircuitPainter } from "@/career/journey/trail/bake/scenery/digital/createCircuitPainter";
import { infinityPalette } from "@/career/journey/trail/bake/scenery/mountInfinity/infinityPalette";
import { mountInfinityBones } from "@/career/journey/trail/bake/scenery/mountInfinity/mountInfinityBones";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const STEPS = 6;
const STEP_RISE = 0.36;
const STEP_DEPTH = 0.62;
const FLOOR = STEPS * STEP_RISE;
const RADIUS = 2.55;
const LIP = 0.03;
const LEDGES = [FLOOR + 0.06, FLOOR + 3.43] as const;
const RING_FACE = 0.4;
const PLATFORM = 2.1;
const ARMS = 3;
const PORTAL_REACH = 0.12;
const STEP_TRACES = [0.8, 1.3] as const;
const STEP_TRACE_REACH = 0.06;
const RUNES = 12;

export const infinityGateShape = {
  portal: [0, FLOOR + RADIUS + 0.35, 0] as TrailVector,
} as const;

function paintBricks({ position: [x, y, z] }: SurfacePoint): number {
  return getSplatNoise({ x: Math.floor(x / 1.1), y: Math.floor(y / 0.72), z: Math.floor(z / 1.1) }) > 0.55
    ? infinityPalette.metal[1]
    : infinityPalette.metal[0];
}

const paintWall = createCircuitPainter({ board: paintBricks, trace: infinityPalette.wire[1], pitch: 0.36 });

function paintSteps(point: SurfacePoint): number {
  const [x, y] = point.position;
  if (STEP_TRACES.some((trace) => Math.abs(Math.abs(x) - trace) < STEP_TRACE_REACH)) {
    return infinityPalette.wire[1];
  }
  return Math.abs(y - Math.round(y / STEP_RISE) * STEP_RISE) < LIP ? infinityPalette.metal[2] : paintBricks(point);
}

function paintMetal(point: SurfacePoint): number {
  const [, y] = point.position;
  return LEDGES.some((ledge) => Math.abs(y - ledge) < LIP) ? infinityPalette.metal[2] : paintWall(point);
}

export function buildInfinityGateParts(): SplatPart[] {
  const { portal } = infinityGateShape;
  const steps = Array.from({ length: STEPS }, (_, index) => {
    const top = FLOOR - index * STEP_RISE;
    return createSdfBox({
      centre: [0, top / 2 - 0.4, 2.2 + index * STEP_DEPTH],
      half: [1.9 + index * 0.05, top / 2 + 0.4, STEP_DEPTH / 2 + 0.02],
    });
  });
  const disc = {
    measure: (x: number, y: number, z: number) =>
      Math.max(Math.hypot(x - portal[0], y - portal[1]) - RADIUS + 0.45, Math.abs(z - portal[2]) - PORTAL_REACH),
    bounds: {
      low: [portal[0] - RADIUS, portal[1] - RADIUS, portal[2] - PORTAL_REACH - 0.01] as TrailVector,
      high: [portal[0] + RADIUS, portal[1] + RADIUS, portal[2] + PORTAL_REACH + 0.01] as TrailVector,
    },
  };
  const runes = Array.from({ length: RUNES }, (_, index) => {
    const turn = (index / RUNES) * Math.PI * 2;
    return createSdfBox({
      centre: [portal[0] + Math.cos(turn) * RADIUS, portal[1] + Math.sin(turn) * RADIUS, portal[2] + 0.46],
      half: [0.17, 0.17, 0.08],
    });
  });
  return [
    { shape: joinSdfShapes(steps), paint: paintSteps, spacing: 0.062 },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, FLOOR / 2 - 0.4, 0], half: [5, FLOOR / 2 + 0.4, 1.95] }),
        createSdfBox({ centre: [0, FLOOR - 0.1, 0], half: [5.2, 0.16, PLATFORM] }),
        ...[-1, 1].flatMap((side) => [
          createSdfBox({ centre: [side * 3.9, FLOOR + 1.5, 0], half: [0.55, 1.6, 0.55] }),
          createSdfBox({ centre: [side * 3.9, FLOOR + 3.25, 0], half: [0.72, 0.18, 0.72] }),
        ]),
      ]),
      paint: paintMetal,
      spacing: 0.066,
    },
    {
      shape: shiftSdfShape({
        shape: createSdfWheel({
          radius: RADIUS + 0.3,
          width: 0.8,
          rim: 0.65,
          hub: -1,
          spokes: 1,
          spokeWidth: -1,
          teeth: RUNES,
          toothDepth: 0.2,
        }),
        by: portal,
      }),
      paint: ({ position: [, , z] }) =>
        z > portal[2] + RING_FACE - LIP ? infinityPalette.metal[2] : infinityPalette.metal[1],
      spacing: 0.058,
      bone: mountInfinityBones.ring,
    },
    {
      shape: joinSdfShapes(runes),
      paint: infinityPalette.rune[0],
      spacing: 0.045,
      kind: SplatKind.GLOW.value,
      bone: mountInfinityBones.ring,
    },
    {
      shape: disc,
      paint: ({ position: [x, y] }) => {
        const across = Math.hypot(x - portal[0], y - portal[1]);
        if (across < 0.42) {
          return infinityPalette.rune[1];
        }
        const swirl = (Math.atan2(y - portal[1], x - portal[0]) / Math.PI / 2) * ARMS + across * 0.62;
        const phase = swirl - Math.floor(swirl);
        if (phase < 0.13) {
          return infinityPalette.portal[2];
        }
        if (phase < 0.36) {
          return infinityPalette.portal[1];
        }
        return phase < 0.7 ? infinityPalette.portal[0] : infinityPalette.portal[3];
      },
      spacing: 0.058,
      kind: SplatKind.GLOW.value,
      bone: mountInfinityBones.portal,
    },
  ];
}
