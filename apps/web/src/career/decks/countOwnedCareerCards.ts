import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { toCountMap } from "@/screens/deckCounts";

type Params = { cardIds: readonly string[]; owned: CareerCounts };

export function countOwnedCareerCards({ cardIds, owned }: Params): number {
  return Object.entries(toCountMap(cardIds)).reduce(
    (sum, [cardId, quantity]) => sum + Math.min(owned[cardId] ?? 0, quantity),
    0,
  );
}
