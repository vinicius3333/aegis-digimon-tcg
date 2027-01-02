import { careerAreas } from "#shared/career/careerAreas";
import type { CareerRegion } from "#shared/career/CareerRegion";
import { isCareerContentOpen } from "#shared/career/isCareerContentOpen";

type Params = { victories: readonly string[] };

export function listClosedCareerRegions({ victories }: Params): CareerRegion[] {
  return careerAreas.filter((region) => !isCareerContentOpen({ region, victories }));
}
