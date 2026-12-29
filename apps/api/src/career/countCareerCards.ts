import type { CareerCounts } from "@aegis/shared/career/CareerContracts";

export function countCareerCards(cardIds: readonly string[]): CareerCounts {
  const counts: CareerCounts = {};
  for (const cardId of cardIds) {
    counts[cardId] = (counts[cardId] ?? 0) + 1;
  }
  return counts;
}
