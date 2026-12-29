import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import { packSurfaces } from "@/career/journey/trail/bake/packSurfaces";
import { listTrailKitModels } from "@/career/journey/trail/bake/scenery/listTrailKitModels";
import { sceneryFloor } from "@/career/journey/trail/bake/scenery/sceneryFloor";

type KitBatch = { name: string; splats: BakedSplat[]; faces: number[] };

type Params = { names?: readonly string[]; detail?: number };

export function bakeKitModels({ names, detail }: Params): KitBatch[] {
  return listTrailKitModels()
    .filter(({ name }) => names?.includes(name) ?? true)
    .map(({ name, parts, lamps = [] }) => ({
      name,
      ...packSurfaces(bakeSurfaces({ parts: [...parts, sceneryFloor], lamps, detail })),
    }));
}
