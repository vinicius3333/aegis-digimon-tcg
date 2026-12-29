import type { CareerRegion } from "@aegis/shared/career/CareerRegion";

type Params = { region: CareerRegion };

export function getCareerRegionScene({ region }: Params): string {
  return region.isPostgame ? "/career-trail/regions/back-dimension.webp" : region.scene;
}
