import { CareerShopStarter, type CareerShopStarterEntry } from "#shared/career/CareerShopStarter";
import { getCareerReleasedProducts } from "#shared/career/getCareerReleasedProducts";
import { getCareerReleaseCutoff } from "#shared/career/getCareerReleaseCutoff";
import { releaseDateForSet } from "#shared/cards/cardPool";

type Params = { victories: readonly string[]; asOf?: string };

export function getCareerOpenStarters({ victories, asOf }: Params): CareerShopStarterEntry[] {
  const products = getCareerReleasedProducts({ victories, asOf });
  const cutoff = getCareerReleaseCutoff(products);
  return Object.values(CareerShopStarter)
    .filter((starter) => {
      const date = releaseDateForSet(starter.productId);
      return date && cutoff && date <= cutoff;
    })
    .reverse();
}
