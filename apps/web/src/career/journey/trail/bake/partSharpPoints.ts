import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SAME_SIDE = 0.75;

type Mesh = Pick<BakedSurface, "splats" | "faces" | "tones">;

function getFaceSpan([a, b, c]: readonly BakedSplat[]): TrailVector {
  const [fromX, fromY, fromZ] = a!.position;
  const along = [b!.position[0] - fromX, b!.position[1] - fromY, b!.position[2] - fromZ] as const;
  const across = [c!.position[0] - fromX, c!.position[1] - fromY, c!.position[2] - fromZ] as const;
  return [
    along[1] * across[2] - along[2] * across[1],
    along[2] * across[0] - along[0] * across[2],
    along[0] * across[1] - along[1] * across[0],
  ];
}

function groupSides(spans: readonly TrailVector[]): TrailVector[] {
  const groups: TrailVector[] = [];
  const largestFirst = [...spans].sort((one, other) => Math.hypot(...other) - Math.hypot(...one));
  for (const [x, y, z] of largestFirst) {
    const size = Math.hypot(x, y, z);
    const group = groups.find(
      (total) => total[0] * x + total[1] * y + total[2] * z >= SAME_SIDE * size * Math.hypot(...total),
    );
    if (group) {
      groups[groups.indexOf(group)] = [group[0] + x, group[1] + y, group[2] + z];
    } else {
      groups.push([x, y, z]);
    }
  }
  return groups.map((total): TrailVector => {
    const length = Math.hypot(...total) || 1;
    return [total[0] / length, total[1] / length, total[2] / length];
  });
}

function findNearestSide(groups: readonly TrailVector[], [x, y, z]: TrailVector): number {
  const reaches = groups.map((side) => side[0] * x + side[1] * y + side[2] * z);
  return reaches.indexOf(Math.max(...reaches));
}

export function partSharpPoints({ splats, faces, tones }: Mesh): Mesh {
  const all = [...splats];
  const spans: TrailVector[] = [];
  const beside = new Map<number, TrailVector[]>();
  for (let first = 0; first < faces.length; first += 3) {
    const face = faces.slice(first, first + 3);
    const span = getFaceSpan(face.map((index) => splats[index]!));
    spans.push(span);
    for (const index of face.filter((corner) => splats[corner]!.isSharp)) {
      const own = beside.get(index);
      if (own) {
        own.push(span);
      } else {
        beside.set(index, [span]);
      }
    }
  }
  const sides = new Map([...beside].map(([index, own]) => [index, groupSides(own)]));
  const known = new Map<string, number>();
  return {
    splats: all,
    faces: faces.map((index, corner) => {
      const splat = splats[index]!;
      if (!splat.isSharp && !splat.isBorder) {
        return index;
      }
      const face = Math.floor(corner / 3);
      const groups = sides.get(index);
      const side = groups ? findNearestSide(groups, spans[face]!) : 0;
      const color = splat.isBorder ? tones![face]! : splat.color;
      const key = `${index}-${side}-${color}`;
      const own = known.get(key) ?? all.push({ ...splat, normal: groups?.[side] ?? splat.normal, color }) - 1;
      known.set(key, own);
      return own;
    }),
  };
}
