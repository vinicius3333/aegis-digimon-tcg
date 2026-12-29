import { getCareerOpenProducts } from "#shared/career/getCareerOpenProducts";

type Params = { victories: readonly string[] };

export function getCareerPrizeProducts({ victories }: Params): string[] {
  return getCareerOpenProducts({ victories }).slice(-4);
}
