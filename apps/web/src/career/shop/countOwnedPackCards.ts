import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";

type Params = { productId: string; owned: CareerCounts };

type Result = { owned: number; total: number };

export function countOwnedPackCards({ productId, owned }: Params): Result {
  const cardIds = new Set(findBoosterProduct(productId)?.printings.map(({ cardId }) => cardId));
  return { owned: [...cardIds].filter((cardId) => (owned[cardId] ?? 0) > 0).length, total: cardIds.size };
}
