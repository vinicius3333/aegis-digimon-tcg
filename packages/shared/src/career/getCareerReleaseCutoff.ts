import type { BoosterProduct } from "#shared/packOpening/BoosterProduct";

export function getCareerReleaseCutoff(products: readonly BoosterProduct[]): string | undefined {
  return products
    .map((product) => product.releaseDate)
    .sort()
    .at(-1);
}
