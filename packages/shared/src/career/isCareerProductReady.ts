import { findBoosterProduct } from "#shared/packOpening/findBoosterProduct";

type Params = { productId: string; asOf?: string };

export function isCareerProductReady({ productId, asOf = new Date().toISOString().slice(0, 10) }: Params): boolean {
  const product = findBoosterProduct(productId);
  return product !== undefined && product.printings.length > 0 && product.releaseDate <= asOf;
}
