import { getCareerJourneyProgress } from "#shared/career/getCareerJourneyProgress";
import { careerAreas } from "#shared/career/careerAreas";
import { careerStartingProducts } from "#shared/career/careerStartingProducts";
import { findBoosterProduct } from "#shared/packOpening/findBoosterProduct";
import type { BoosterProduct } from "#shared/packOpening/BoosterProduct";
import { isCareerRegionComplete } from "#shared/career/isCareerRegionComplete";

type Params = { victories: readonly string[]; asOf?: string };

export function getCareerReleasedProducts({
  victories,
  asOf = new Date().toISOString().slice(0, 10),
}: Params): BoosterProduct[] {
  const unlocked = careerAreas
    .filter((region) =>
      region.requiresCompleteJourney
        ? getCareerJourneyProgress({ victories }).isComplete
        : isCareerRegionComplete({ region, victories }),
    )
    .flatMap((region) => region.opens);
  return [...careerStartingProducts, ...unlocked]
    .map(findBoosterProduct)
    .filter((product) => product !== undefined)
    .filter((product) => product.releaseDate <= asOf);
}
