import { careerAreas } from "#shared/career/careerAreas";
import type { CareerRegion } from "#shared/career/CareerRegion";
import { isCareerRegionCleared } from "#shared/career/isCareerRegionCleared";

type Params = { region: CareerRegion; victories: readonly string[] };

export function isCareerRegionOpen({ region, victories }: Params): boolean {
  const required = careerAreas.find((entry) => entry.id === region.requires);
  return !required || isCareerRegionCleared({ region: required, victories });
}
