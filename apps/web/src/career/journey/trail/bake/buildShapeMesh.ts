import { findSharpPoint } from "@/career/journey/trail/bake/findSharpPoint";
import { findSurfaceCrossing } from "@/career/journey/trail/bake/findSurfaceCrossing";
import { getMiddlePoint } from "@/career/journey/trail/bake/getMiddlePoint";
import { projectOntoSurface } from "@/career/journey/trail/bake/projectOntoSurface";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const CELL_REACH = 2.4;
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const EDGES = CORNERS.flatMap((from) =>
  [1, 2, 4].filter((step) => (from & step) === 0).map((step) => [from, from + step] as const),
);
const SIDES = [
  { edge: 1, first: [0, 1, 0], second: [0, 0, 1] },
  { edge: 2, first: [0, 0, 1], second: [1, 0, 0] },
  { edge: 4, first: [1, 0, 0], second: [0, 1, 0] },
] as const;

type Params = { shape: SdfShape; spacing: number };

type Cell = { at: TrailVector; point: number; signs: number };

function getCellKey(x: number, y: number, z: number): number {
  return (x + 4096) * 67108864 + (y + 4096) * 8192 + (z + 4096);
}

function getGap(points: readonly SurfacePoint[], from: number, to: number): number {
  const [x, y, z] = points[from]!.position;
  const [otherX, otherY, otherZ] = points[to]!.position;
  return Math.hypot(x - otherX, y - otherY, z - otherZ);
}

function getFacing(points: readonly SurfacePoint[], quad: readonly number[]): number {
  const [a, b, c, d] = quad.map((index) => points[index]!);
  const along = c!.position.map((value, axis) => value - a!.position[axis]!);
  const across = d!.position.map((value, axis) => value - b!.position[axis]!);
  const [x, y, z] = [0, 1, 2].map((axis) => a!.normal[axis]! + b!.normal[axis]! + c!.normal[axis]! + d!.normal[axis]!);
  return (
    (along[1]! * across[2]! - along[2]! * across[1]!) * x! +
    (along[2]! * across[0]! - along[0]! * across[2]!) * y! +
    (along[0]! * across[1]! - along[1]! * across[0]!) * z!
  );
}

export function buildShapeMesh({ shape: { measure, bounds }, spacing }: Params): {
  points: SurfacePoint[];
  faces: number[];
} {
  const points: SurfacePoint[] = [];
  const cells = new Map<number, Cell>();
  const [lowX, lowY, lowZ] = bounds.low.map((value) => Math.floor(value / spacing) - 1);
  const [highX, highY, highZ] = bounds.high.map((value) => Math.ceil(value / spacing) + 1);

  function addCell(x: number, y: number, z: number): void {
    const corners = CORNERS.map((corner): TrailVector => [
      (x + (corner & 1)) * spacing,
      (y + ((corner >> 1) & 1)) * spacing,
      (z + (corner >> 2)) * spacing,
    ]);
    const distances = corners.map((corner) => measure(...corner));
    const signs = distances.reduce((mask, distance, corner) => mask | (distance < 0 ? 1 << corner : 0), 0);
    if (signs === 0 || signs === 255) {
      return;
    }
    const crossings = EDGES.filter(([from, to]) => ((signs >> from) & 1) !== ((signs >> to) & 1)).map(([from, to]) =>
      findSurfaceCrossing({
        measure,
        from: { at: corners[from]!, distance: distances[from]! },
        to: { at: corners[to]!, distance: distances[to]! },
      }),
    );
    cells.set(getCellKey(x, y, z), { at: [x, y, z], point: points.length, signs });
    const start = getMiddlePoint(crossings);
    points.push(
      findSharpPoint({ measure, crossings, spacing }) ??
        projectOntoSurface({ measure, start }) ?? { position: start, normal: [0, 1, 0] },
    );
  }

  for (let z = lowZ!; z < highZ!; z += 1) {
    for (let y = lowY!; y < highY!; y += 1) {
      for (let x = lowX!; x < highX!; x += 1) {
        const distance = Math.abs(measure((x + 0.5) * spacing, (y + 0.5) * spacing, (z + 0.5) * spacing));
        if (distance > spacing * CELL_REACH) {
          x += Math.floor((distance - spacing * CELL_REACH) / spacing);
          continue;
        }
        addCell(x, y, z);
      }
    }
  }

  const facings = SIDES.flatMap(({ edge, first, second }) => {
    const outward: number[] = [];
    const inward: number[] = [];
    for (const { at, point, signs } of cells.values()) {
      if ((signs & 1) === ((signs >> edge) & 1)) {
        continue;
      }
      const [x, y, z] = at;
      const beside = cells.get(getCellKey(x - first[0], y - first[1], z - first[2]));
      const behind = cells.get(getCellKey(x - second[0], y - second[1], z - second[2]));
      const corner = cells.get(
        getCellKey(x - first[0] - second[0], y - first[1] - second[1], z - first[2] - second[2]),
      );
      if (!beside || !behind || !corner) {
        continue;
      }
      const quad = [point, beside.point, corner.point, behind.point];
      if (getFacing(points, quad) < 0) {
        inward.push(point, behind.point, corner.point, beside.point);
      } else {
        outward.push(...quad);
      }
    }
    return [outward, inward];
  });
  const quads = facings.flat();
  const faces: number[] = [];
  for (let first = 0; first < quads.length; first += 4) {
    const [a, b, c, d] = quads.slice(first, first + 4);
    faces.push(
      ...(getGap(points, a!, c!) <= getGap(points, b!, d!) ? [a!, b!, c!, a!, c!, d!] : [a!, b!, d!, b!, c!, d!]),
    );
  }
  return { points, faces };
}
