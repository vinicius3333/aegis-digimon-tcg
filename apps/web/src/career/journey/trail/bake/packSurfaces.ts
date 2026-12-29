import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { mergeSurfaces } from "@/career/journey/trail/bake/mergeSurfaces";
import { simplifySurface } from "@/career/journey/trail/bake/simplifySurface";

export function packSurfaces(surfaces: readonly BakedSurface[]): { splats: BakedSplat[]; faces: number[] } {
  return mergeSurfaces(surfaces.map(simplifySurface));
}
