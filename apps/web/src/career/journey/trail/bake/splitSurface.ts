import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { keepUsedPoints } from "@/career/journey/trail/bake/keepUsedPoints";

type Params = { surface: BakedSurface; getTile: (splat: BakedSplat) => number };

export function splitSurface({ surface: { part, splats, faces }, getTile }: Params): Map<number, BakedSurface> {
  const tiles = new Map<number, number[]>();
  for (let first = 0; first < faces.length; first += 3) {
    const face = faces.slice(first, first + 3);
    const tile = getTile(splats[face[0]!]!);
    const own = tiles.get(tile);
    if (own) {
      own.push(...face);
    } else {
      tiles.set(tile, face);
    }
  }
  return new Map(
    [...tiles].map(([tile, chosen]) => {
      const used = keepUsedPoints({ points: splats, faces: chosen });
      return [tile, { part, splats: used.points, faces: used.faces }];
    }),
  );
}
