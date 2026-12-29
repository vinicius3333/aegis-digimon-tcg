import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { isColorApart } from "@/career/journey/trail/bake/isColorApart";
import { keepUsedPoints } from "@/career/journey/trail/bake/keepUsedPoints";
import { partSharpPoints } from "@/career/journey/trail/bake/partSharpPoints";

const MOST_PASSES = 20;
const FEWEST_MERGES = 0.01;
const LONGEST_EDGE = 1.6;
const LARGEST_GAP = 0.012;
const LIKE_LIGHT = 0.09;
const LIKE_COLOR = 13;
const LIKE_SWAY = 0.012;
const LIKE_NORMAL = 0.955;
const LIKE_FACE = 0.97;
const CREASE = 0.9;
const STRAIGHT = 0.9995;
const FAIR_SHAPE = 0.12;

type Vector = readonly [number, number, number];

type Neighbours = { ring: number[]; borders: number[]; lines: number[] };

function subtract(left: Vector, right: Vector): Vector {
  return [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
}

function dot(left: Vector, right: Vector): number {
  return left[0] * right[0] + left[1] * right[1] + left[2] * right[2];
}

function getCross(along: Vector, across: Vector): Vector {
  return [
    along[1] * across[2] - along[2] * across[1],
    along[2] * across[0] - along[0] * across[2],
    along[0] * across[1] - along[1] * across[0],
  ];
}

function getFaceNormal(a: Vector, b: Vector, c: Vector): Vector {
  return getCross(subtract(b, a), subtract(c, a));
}

function isAlike(left: BakedSplat, right: BakedSplat): boolean {
  return (
    (left.isSharp || right.isSharp || dot(left.normal, right.normal) > LIKE_NORMAL) &&
    Math.abs(left.openness - right.openness) < LIKE_LIGHT &&
    Math.abs(left.sun - right.sun) < LIKE_LIGHT &&
    Math.abs(left.lamp - right.lamp) < LIKE_LIGHT &&
    Math.abs(left.sway - right.sway) < LIKE_SWAY &&
    (left.isBorder ||
      right.isBorder ||
      [16, 8, 0].every(
        (shift) => Math.abs(((left.color >> shift) & 255) - ((right.color >> shift) & 255)) < LIKE_COLOR,
      ))
  );
}

export function simplifySurface({ part, splats, faces: allFaces, tones: allTones }: BakedSurface): BakedSurface {
  let faces = Int32Array.from(allFaces);
  let tones = allTones;
  const gaps = new Float32Array(splats.length);

  function runPass(): number {
    const starts = new Int32Array(splats.length + 1);
    for (const index of faces) {
      starts[index + 1]! += 1;
    }
    for (let index = 0; index < splats.length; index += 1) {
      starts[index + 1]! += starts[index]!;
    }
    const ends = starts.slice(0, -1);
    const facesAt = new Int32Array(faces.length);
    faces.forEach((index, corner) => {
      facesAt[ends[index]!] = Math.floor(corner / 3);
      ends[index]! += 1;
    });
    const isGone = new Uint8Array(faces.length / 3);
    const isLocked = new Uint8Array(splats.length);

    function listFaces(vertex: number): number[] {
      return Array.from(facesAt.subarray(starts[vertex], starts[vertex + 1])).filter((face) => !isGone[face]);
    }

    function isCrease(left: number, right: number): boolean {
      const [one, other] = [left, right].map((face) =>
        getFaceNormal(
          splats[faces[face * 3]!]!.position,
          splats[faces[face * 3 + 1]!]!.position,
          splats[faces[face * 3 + 2]!]!.position,
        ),
      ) as [Vector, Vector];
      return dot(one, other) < CREASE * Math.sqrt(dot(one, one) * dot(other, other));
    }

    function listNeighbours(vertex: number, around: readonly number[]): Neighbours | undefined {
      const { isBorder, isSharp } = splats[vertex]!;
      const ring: number[] = [];
      const beside: number[][] = [];
      for (const face of around) {
        for (let corner = face * 3; corner < face * 3 + 3; corner += 1) {
          const other = faces[corner]!;
          if (other === vertex) {
            continue;
          }
          const known = ring.indexOf(other);
          if (known < 0) {
            ring.push(other);
            beside.push([face]);
          } else {
            beside[known]!.push(face);
          }
        }
      }
      const borders = ring.filter((_, index) => beside[index]!.length === 1);
      if (beside.some(({ length }) => length > 2) || (borders.length !== 0 && borders.length !== 2)) {
        return undefined;
      }
      const lines = ring.filter((other, index) => {
        const [one, next] = beside[index]!;
        if (next === undefined) {
          return true;
        }
        return (
          (isBorder && splats[other]!.isBorder && isColorApart(tones![one!]!, tones![next]!)) ||
          (isSharp && splats[other]!.isSharp && isCrease(one!, next))
        );
      });
      return { ring, borders, lines };
    }

    function rateMerge(vertex: number, target: number, around: readonly number[]): { shape: number; gap: number } {
      const from = splats[vertex]!.position;
      const to = splats[target]!.position;
      let shape = 1;
      let gap = 0;
      for (const face of around) {
        const corners = [faces[face * 3]!, faces[face * 3 + 1]!, faces[face * 3 + 2]!];
        if (corners.includes(target)) {
          continue;
        }
        const [a, b, c] = corners.map((index) => splats[index]!.position);
        const [nextA, nextB, nextC] = corners.map((index) => (index === vertex ? to : splats[index]!.position));
        const before = getFaceNormal(a!, b!, c!);
        const after = getFaceNormal(nextA!, nextB!, nextC!);
        const area = Math.sqrt(dot(after, after));
        const edges = [subtract(nextB!, nextA!), subtract(nextC!, nextB!), subtract(nextA!, nextC!)].map((edge) =>
          dot(edge, edge),
        );
        if (
          area < 1e-9 ||
          dot(before, after) < LIKE_FACE * area * Math.sqrt(dot(before, before)) ||
          Math.max(...edges) > LONGEST_EDGE ** 2
        ) {
          return { shape: 0, gap };
        }
        shape = Math.min(shape, (3.4641 * area) / (edges[0]! + edges[1]! + edges[2]!));
        gap = Math.max(gap, Math.abs(dot(subtract(from, to), after)) / area);
      }
      return { shape, gap: gap + gaps[vertex]! };
    }

    function getLineBend(vertex: number, [back, ahead]: readonly number[], isOpen: boolean): number {
      const [from, to] = [back!, ahead!].map((index) =>
        subtract(splats[index]!.position, splats[vertex]!.position),
      ) as [Vector, Vector];
      const straightness = -dot(from, to) / Math.sqrt(dot(from, from) * dot(to, to));
      if (straightness < (isOpen ? STRAIGHT : LIKE_FACE)) {
        return Infinity;
      }
      const chord = subtract(to, from);
      const area = getCross(from, to);
      return Math.sqrt(dot(area, area) / dot(chord, chord));
    }

    let merges = 0;
    for (let vertex = 0; vertex < splats.length; vertex += 1) {
      if (isLocked[vertex] || starts[vertex] === starts[vertex + 1]) {
        continue;
      }
      const own = splats[vertex]!;
      const around = listFaces(vertex);
      const near = around.length > 0 ? listNeighbours(vertex, around) : undefined;
      if (!near || !near.ring.every((index) => isAlike(own, splats[index]!))) {
        continue;
      }
      const { ring, borders, lines } = near;
      const isOnLine = lines.length > 0 || own.isBorder || own.isSharp;
      if (isOnLine && lines.length !== 2) {
        continue;
      }
      const bend = isOnLine ? getLineBend(vertex, lines, borders.length === 2) : 0;
      let best = { target: -1, shape: FAIR_SHAPE, gap: 0 };
      for (const target of isOnLine ? lines : ring) {
        if (isLocked[target]) {
          continue;
        }
        const rated = rateMerge(vertex, target, around);
        const gap = rated.gap + bend;
        if (rated.shape <= best.shape || gap > LARGEST_GAP) {
          continue;
        }
        const beside = listNeighbours(target, listFaces(target));
        const shared = beside?.ring.filter((index) => ring.includes(index)).length;
        if (shared === (borders.length === 2 ? 1 : 2)) {
          best = { target, shape: rated.shape, gap };
        }
      }
      if (best.target < 0) {
        continue;
      }
      for (const face of around) {
        const corners = faces.subarray(face * 3, face * 3 + 3);
        if (corners.includes(best.target)) {
          isGone[face] = 1;
        } else {
          corners[corners.indexOf(vertex)] = best.target;
        }
      }
      gaps[best.target] = Math.max(gaps[best.target]!, best.gap);
      isLocked[best.target] = 1;
      merges += 1;
    }
    faces = faces.filter((_, corner) => !isGone[Math.floor(corner / 3)]);
    tones = tones?.filter((_, face) => !isGone[face]);
    return merges;
  }

  for (let pass = 0; pass < MOST_PASSES && runPass() > splats.length * FEWEST_MERGES; pass += 1);
  const parted = partSharpPoints({ splats, faces: Array.from(faces), tones });
  const used = keepUsedPoints({ points: parted.splats, faces: parted.faces });
  return { part, splats: used.points, faces: used.faces };
}
