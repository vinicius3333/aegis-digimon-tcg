import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { getCareerOpenStarters } from "@aegis/shared/career/getCareerOpenStarters";
import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { isCareerProductReady } from "@aegis/shared/career/isCareerProductReady";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { findNextRegionFoe } from "@/career/findNextRegionFoe";

type Params = { victories: readonly string[]; asOf?: string; showStarters?: boolean };

type CareerUnlock = {
  region: CareerRegion;
  productIds: readonly string[];
  starters?: readonly CareerShopStarterEntry[];
  foeId: string | undefined;
};

export function findNextCareerUnlock({ victories, asOf, showStarters }: Params): CareerUnlock | undefined {
  const openProducts = getCareerOpenProducts({ victories, asOf });
  const openStarters = showStarters ? getCareerOpenStarters({ victories, asOf }) : [];
  for (const region of careerAreas) {
    const productIds = region.opens.filter(
      (productId) => !openProducts.includes(productId) && isCareerProductReady({ productId, asOf }),
    );
    if (productIds.length > 0) {
      const projected = region.requiresCompleteJourney
        ? careerRivalIds
        : [...victories, ...region.foes.map(({ id }) => id)];
      const starters = showStarters
        ? getCareerOpenStarters({ asOf, victories: projected }).filter(
            (starter) => !openStarters.some((current) => current.value === starter.value),
          )
        : undefined;
      if (starters?.length === 0) {
        continue;
      }
      const ownFoe = isCareerRegionOpen({ region, victories }) ? findNextRegionFoe({ region, victories }) : undefined;
      return { region, productIds, starters, foeId: ownFoe?.id ?? findNextCareerFoe({ victories })?.foe.id };
    }
  }
  return undefined;
}
