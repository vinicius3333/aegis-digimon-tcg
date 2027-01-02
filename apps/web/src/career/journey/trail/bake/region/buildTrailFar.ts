import { keepUsedPoints } from "@/career/journey/trail/bake/keepUsedPoints";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import type { SplatCloud, SplatGroup } from "@/career/journey/trail/splat/SplatCloud";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const CELL = 0.43;
const STEP = 0.032;
const CAMERA_SPREAD = 0.6;

type RegionCloud = { name: string; cloud: SplatCloud };

type CoarsePoint = { index: number; total: [number, number, number]; count: number };

type CoarseMesh = { points: CoarsePoint[]; faces: number[] };

function isFacingCamera(corners: readonly CoarsePoint[]): boolean {
  const [a, b, c] = corners.map(({ total, count }) => total.map((value) => value / count));
  const along = b!.map((value, axis) => value - a![axis]!);
  const across = c!.map((value, axis) => value - a![axis]!);
  const x = along[1]! * across[2]! - along[2]! * across[1]!;
  const y = along[2]! * across[0]! - along[0]! * across[2]!;
  const z = along[0]! * across[1]! - along[1]! * across[0]!;
  return z + CAMERA_SPREAD * (Math.abs(x) + Math.max(y, 0)) > 0;
}

function thinOut({ place, look, step, faces = new Uint32Array() }: SplatCloud): CoarseMesh {
  const cell = CELL / step;
  const points: CoarsePoint[] = [];
  const known = new Map<string, number>();
  const spots = new Map<number, number>();
  const taken = new Set<string>();
  const kept: number[] = [];

  function getSpot(index: number): number {
    const seen = spots.get(index);
    if (seen !== undefined) {
      return seen;
    }
    const at = index * 4;
    const position = [...place.subarray(at, at + 3)];
    const key = position.map((value) => Math.floor(value / cell)).join() + `,${look[at + 3]}`;
    const spot = known.get(key) ?? points.push({ index, total: [0, 0, 0], count: 0 }) - 1;
    const point = points[spot]!;
    position.forEach((value, axis) => (point.total[axis]! += value));
    point.count += 1;
    known.set(key, spot);
    spots.set(index, spot);
    return spot;
  }

  for (let first = 0; first < faces.length; first += 3) {
    const [a, b, c] = [getSpot(faces[first]!), getSpot(faces[first + 1]!), getSpot(faces[first + 2]!)];
    if (a === b || b === c || a === c) {
      continue;
    }
    const lowest = Math.min(a, b, c);
    const turned = lowest === a ? [a, b, c] : lowest === b ? [b, c, a] : [c, a, b];
    const key = turned.join();
    if (!taken.has(key)) {
      taken.add(key);
      kept.push(...turned);
    }
  }
  const seen: number[] = [];
  for (let first = 0; first < kept.length; first += 3) {
    const corners = kept.slice(first, first + 3);
    if (isFacingCamera(corners.map((spot) => points[spot]!))) {
      seen.push(...corners);
    }
  }
  return keepUsedPoints({ points, faces: seen });
}

function getCorner(cloud: SplatCloud, corner: "low" | "high", pick: (...values: number[]) => number): TrailVector {
  const [x, y, z] = [0, 1, 2].map((axis) => pick(...cloud.groups.map((group) => group[corner][axis]!)));
  return [x!, y!, z!];
}

export function buildTrailFar(regions: readonly RegionCloud[]): SplatCloud {
  const entries = regions.map(({ name, cloud }) => ({ name, cloud, mesh: thinOut(cloud) }));
  const [originX, originY, originZ] = [0, 1, 2].map((axis) =>
    Math.min(...regions.map(({ cloud }) => cloud.origin[axis]!)),
  );
  const origin: TrailVector = [originX!, originY!, originZ!];
  const count = entries.reduce((sum, { mesh }) => sum + mesh.points.length, 0);
  const place = new Uint16Array(count * 4);
  const look = new Uint8Array(count * 4);
  const light = new Uint8Array(count * 4);
  const faces: number[] = [];
  const groups: SplatGroup[] = [];
  let next = 0;
  for (const { name, cloud, mesh } of entries) {
    groups.push({
      name,
      first: next,
      count: mesh.points.length,
      low: getCorner(cloud, "low", Math.min),
      high: getCorner(cloud, "high", Math.max),
      faces: { first: faces.length / 3, count: mesh.faces.length / 3 },
      ...(cloud.fade ? { fade: cloud.fade } : {}),
    });
    for (const spot of mesh.faces) {
      faces.push(next + spot);
    }
    for (const { index, total, count: merged } of mesh.points) {
      const from = index * 4;
      const to = next * 4;
      for (let axis = 0; axis < 3; axis += 1) {
        const value = cloud.origin[axis]! + (total[axis]! / merged) * cloud.step - origin[axis]!;
        place[to + axis] = Math.round(value / STEP);
      }
      const kind = Math.floor(cloud.look[from + 3]! / splatPacking.kindStride);
      const bone = cloud.look[from + 3]! % splatPacking.kindStride;
      const isFading = bone === SplatBone.FADE.value || cloud.fade?.movingBones?.includes(bone);
      look.set(cloud.look.subarray(from, from + 3), to);
      look[to + 3] = kind * splatPacking.kindStride + (isFading ? SplatBone.FADE.value : SplatBone.STILL.value);
      light.set(cloud.light.subarray(from, from + 4), to);
      next += 1;
    }
  }
  return {
    count,
    origin,
    step: STEP,
    palette: [],
    groups,
    placements: regions.flatMap(({ cloud }) => cloud.placements),
    motions: [],
    place,
    look,
    light,
    faces: Uint32Array.from(faces),
  };
}
