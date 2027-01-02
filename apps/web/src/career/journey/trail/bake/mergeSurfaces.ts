import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";

export function mergeSurfaces(surfaces: readonly BakedSurface[]): { splats: BakedSplat[]; faces: number[] } {
  let start = 0;
  const faces = surfaces.flatMap((surface) => {
    const moved = surface.faces.map((index) => index + start);
    start += surface.splats.length;
    return moved;
  });
  return { splats: surfaces.flatMap(({ splats }) => splats), faces };
}
