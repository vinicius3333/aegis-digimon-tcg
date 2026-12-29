import { getMiddlePoint } from "@/career/journey/trail/bake/getMiddlePoint";
import type { SdfMeasure } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const PROBE = 0.002;
const SMOOTH = 0.86;
const PULL = 0.02;
const REACH = 0.9;

type Row = [number, number, number];

type Params = { measure: SdfMeasure; crossings: readonly TrailVector[]; spacing: number };

function getDeterminant(a: TrailVector, b: TrailVector, c: TrailVector): number {
  return a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]);
}

export function findSharpPoint({ measure, crossings, spacing }: Params): SurfacePoint | undefined {
  const facets = crossings.map(([x, y, z]): SurfacePoint => {
    const distance = measure(x, y, z);
    const slopeX = measure(x + PROBE, y, z) - distance;
    const slopeY = measure(x, y + PROBE, z) - distance;
    const slopeZ = measure(x, y, z + PROBE) - distance;
    const length = Math.hypot(slopeX, slopeY, slopeZ) || 1;
    const normal: TrailVector = [slopeX / length, slopeY / length, slopeZ / length];
    return {
      position: [x - distance * normal[0], y - distance * normal[1], z - distance * normal[2]],
      normal,
    };
  });
  const lean = getMiddlePoint(facets.map(({ normal }) => normal));
  const length = Math.hypot(...lean);
  if (length < 0.2) {
    return undefined;
  }
  const facing: TrailVector = [lean[0] / length, lean[1] / length, lean[2] / length];
  if (facets.every(({ normal }) => normal[0] * facing[0] + normal[1] * facing[1] + normal[2] * facing[2] > SMOOTH)) {
    return undefined;
  }
  const centre = getMiddlePoint(facets.map(({ position }) => position));
  const rows: readonly [Row, Row, Row] = [
    [PULL, 0, 0],
    [0, PULL, 0],
    [0, 0, PULL],
  ];
  const goal: Row = [0, 0, 0];
  for (const { position, normal } of facets) {
    const offset =
      normal[0] * (position[0] - centre[0]) +
      normal[1] * (position[1] - centre[1]) +
      normal[2] * (position[2] - centre[2]);
    for (let row = 0; row < 3; row += 1) {
      goal[row]! += normal[row]! * offset;
      for (let column = 0; column < 3; column += 1) {
        rows[row]![column]! += normal[row]! * normal[column]!;
      }
    }
  }
  const [first, second, third] = rows;
  const whole = getDeterminant(first, second, third);
  const move: TrailVector = [
    getDeterminant(goal, second, third) / whole,
    getDeterminant(first, goal, third) / whole,
    getDeterminant(first, second, goal) / whole,
  ];
  if (Math.hypot(...move) > spacing * REACH) {
    return undefined;
  }
  return { position: [centre[0] + move[0], centre[1] + move[1], centre[2] + move[2]], normal: facing, isSharp: true };
}
