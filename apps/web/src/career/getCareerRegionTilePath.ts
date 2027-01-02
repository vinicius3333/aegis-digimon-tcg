import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";

type Params = { region: CareerRegion };

export function getCareerRegionTilePath({ region }: Params): string {
  return getCareerRegionScene({ region }).replace("/regions/", "/tiles/regions/");
}
