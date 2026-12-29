import { getCareerReleasedProducts } from "#shared/career/getCareerReleasedProducts";

type Params = { victories: readonly string[]; asOf?: string };

export function getCareerOpenProducts(params: Params): string[] {
  return getCareerReleasedProducts(params)
    .filter(({ printings }) => printings.length > 0)
    .map(({ value }) => value);
}
