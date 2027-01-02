import type { CareerRegion } from "#shared/career/CareerRegion";
import { getCareerJourneyProgress } from "#shared/career/getCareerJourneyProgress";
import { isCareerRegionCleared } from "#shared/career/isCareerRegionCleared";

type Params = { region: CareerRegion; victories: readonly string[] };

export function isCareerContentOpen({ region, victories }: Params): boolean {
  return region.requiresCompleteJourney
    ? getCareerJourneyProgress({ victories }).isComplete
    : isCareerRegionCleared({ region, victories });
}
