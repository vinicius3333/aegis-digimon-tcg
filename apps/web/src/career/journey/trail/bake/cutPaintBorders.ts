import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import { isColorApart } from "@/career/journey/trail/bake/isColorApart";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SEARCH_STEPS = 6;

type Mesh = { splats: readonly BakedSplat[]; faces: readonly number[] };

type Params = Mesh & { paint: SplatPainter };

type CutMesh = Mesh & { tones: number[] };

function mixVectors(from: TrailVector, to: TrailVector, share: number): TrailVector {
  return [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
    from[2] + (to[2] - from[2]) * share,
  ];
}

function mixSplats(from: BakedSplat, to: BakedSplat, share: number): BakedSplat {
  const mix = (field: "openness" | "sun" | "lamp" | "sway") => from[field] + (to[field] - from[field]) * share;
  const normal = mixVectors(from.normal, to.normal, share);
  const length = Math.hypot(...normal) || 1;
  return {
    ...from,
    isSharp: from.isSharp && to.isSharp,
    position: mixVectors(from.position, to.position, share),
    normal: [normal[0] / length, normal[1] / length, normal[2] / length],
    openness: mix("openness"),
    sun: mix("sun"),
    lamp: mix("lamp"),
    sway: mix("sway"),
  };
}

function getEdgeKey(from: number, to: number): number {
  return Math.min(from, to) * 67108864 + Math.max(from, to);
}

function addThinDetails({ splats, faces, paint }: Params): Mesh {
  const all = [...splats];
  const middles = new Map<number, number | undefined>();
  function findMiddle(from: number, to: number): number | undefined {
    const key = getEdgeKey(from, to);
    if (!middles.has(key)) {
      const middle = mixSplats(splats[from]!, splats[to]!, 0.5);
      const color = paint(middle);
      const isThin = isColorApart(color, splats[from]!.color) && isColorApart(color, splats[to]!.color);
      middles.set(key, isThin ? all.push({ ...middle, color }) - 1 : undefined);
    }
    return middles.get(key);
  }
  const finer: number[] = [];
  for (let first = 0; first < faces.length; first += 3) {
    const corners = [faces[first]!, faces[first + 1]!, faces[first + 2]!];
    const inner = corners.map((corner, index) => findMiddle(corner, corners[(index + 1) % 3]!));
    const outline = corners.flatMap((corner, index) => [corner, inner[index]].filter((point) => point !== undefined));
    if (outline.length === 6) {
      const [a, ab, b, bc, c, ca] = outline as [number, number, number, number, number, number];
      finer.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      continue;
    }
    const start = Math.max(
      0,
      outline.findIndex((point) => !corners.includes(point)),
    );
    for (let step = 1; step < outline.length - 1; step += 1) {
      finer.push(
        outline[start]!,
        outline[(start + step) % outline.length]!,
        outline[(start + step + 1) % outline.length]!,
      );
    }
  }
  return { splats: all, faces: finer };
}

export function cutPaintBorders({ paint, ...mesh }: Params): CutMesh {
  const { splats, faces } = addThinDetails({ paint, ...mesh });
  const all = [...splats];
  const cuts = new Map<number, number>();

  function getCut(from: number, to: number): number {
    const key = getEdgeKey(from, to);
    const found = cuts.get(key);
    if (found !== undefined) {
      return found;
    }
    const [start, end] = [splats[from]!, splats[to]!];
    let known = 0;
    let beyond = 1;
    for (let step = 0; step < SEARCH_STEPS; step += 1) {
      const share = (known + beyond) / 2;
      if (isColorApart(paint(mixSplats(start, end, share)), start.color)) {
        beyond = share;
      } else {
        known = share;
      }
    }
    const cut = all.push({ ...mixSplats(start, end, (known + beyond) / 2), isBorder: true }) - 1;
    cuts.set(key, cut);
    return cut;
  }

  const parted: number[] = [];
  const tones: number[] = [];
  function add(owner: number, corners: readonly number[]): void {
    parted.push(...corners);
    for (let first = 0; first < corners.length; first += 3) {
      tones.push(splats[owner]!.color);
    }
  }

  for (let first = 0; first < faces.length; first += 3) {
    const corners = [faces[first]!, faces[first + 1]!, faces[first + 2]!] as const;
    const isApart = corners.map((corner, index) =>
      isColorApart(splats[corner]!.color, splats[corners[(index + 1) % 3]!]!.color),
    );
    const count = isApart.filter(Boolean).length;
    if (count < 2) {
      add(corners[0], corners);
      continue;
    }
    if (count === 2) {
      const lone = (isApart.indexOf(false) + 2) % 3;
      const [tip, next, last] = [corners[lone]!, corners[(lone + 1) % 3]!, corners[(lone + 2) % 3]!];
      const ahead = getCut(tip, next);
      const behind = getCut(tip, last);
      add(tip, [tip, ahead, behind]);
      add(next, [ahead, next, last, ahead, last, behind]);
      continue;
    }
    const sides = corners.map((corner, index) => getCut(corner, corners[(index + 1) % 3]!));
    const [a, b, c] = sides.map((side) => all[side]!);
    const centre = all.push({ ...mixSplats(mixSplats(a!, b!, 0.5), c!, 1 / 3), isBorder: true }) - 1;
    corners.forEach((corner, index) => {
      add(corner, [corner, sides[index]!, centre, corner, centre, sides[(index + 2) % 3]!]);
    });
  }
  return { splats: all, faces: parted, tones };
}
