import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { getCareerOpenStarters } from "@aegis/shared/career/getCareerOpenStarters";
import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { isCareerProductReady } from "@aegis/shared/career/isCareerProductReady";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { findNextRegionFoe } from "@/career/findNextRegionFoe";

type Params = {
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  asOf?: string;
  showStarters?: boolean;
};

type CareerUnlock = {
  region: CareerRegion;
  goalRegion: CareerRegion;
  productIds: readonly string[];
  starters?: readonly CareerShopStarterEntry[];
  foeId: string | undefined;
};

export function findNextCareerUnlock({ profile, asOf, showStarters }: Params): CareerUnlock | undefined {
  const { victories } = profile;
  const unlocks = listCareerUnlocks(profile);
  const openProducts = getCareerOpenProducts({ victories: unlocks, asOf });
  const openStarters = showStarters ? getCareerOpenStarters({ victories: unlocks, asOf }) : [];
  for (const region of careerAreas) {
    const productIds = region.opens.filter(
      (productId) => !openProducts.includes(productId) && isCareerProductReady({ productId, asOf }),
    );
    if (productIds.length > 0) {
      const projected = region.requiresCompleteJourney
        ? careerRivalIds
        : [...unlocks, ...region.foes.map(({ id }) => id)];
      const starters = showStarters
        ? getCareerOpenStarters({ asOf, victories: projected }).filter(
            (starter) => !openStarters.some((current) => current.value === starter.value),
          )
        : undefined;
      if (starters?.length === 0) {
        continue;
      }
      const ownFoe = isCareerRegionOpen({ region, victories }) ? findNextRegionFoe({ region, victories }) : undefined;
      const next = ownFoe ? { region, foe: ownFoe } : findNextCareerFoe({ victories });
      return { region, goalRegion: next?.region ?? region, productIds, starters, foeId: next?.foe.id };
    }
  }
  return undefined;
}
