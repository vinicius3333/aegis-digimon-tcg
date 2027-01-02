import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { TrailRegionReach } from "@/career/journey/trail/getTrailRegionReach";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatRegion } from "@/career/journey/trail/splat/splatRegion";

const COLUMNS = Math.ceil((splatRegion.halfWidth * 2) / splatRegion.tile);

type Params = { splat: BakedSplat; reach: TrailRegionReach };

export function getSplatTile({ splat: { position, bone, kind }, reach }: Params): number {
  const rows = Math.ceil((reach.end - reach.start) / splatRegion.tile);
  if (bone !== SplatBone.STILL.value || kind >= SplatKind.WANDER.value) {
    return rows * COLUMNS;
  }
  const row = Math.floor((-position[2] - reach.start) / splatRegion.tile);
  const column = Math.floor((position[0] + splatRegion.halfWidth) / splatRegion.tile);
  return Math.min(rows - 1, Math.max(0, row)) * COLUMNS + Math.min(COLUMNS - 1, Math.max(0, column));
}
