import type { CareerCounts, CareerDeck } from "#shared/career/CareerContracts";

export function getCareerReservedCopies(decks: readonly CareerDeck[]): CareerCounts {
  const reserved: CareerCounts = {};
  for (const deck of decks) {
    const needed: CareerCounts = {};
    for (const id of [...deck.mainDeck, ...deck.eggDeck]) {
      needed[id] = (needed[id] ?? 0) + 1;
      reserved[id] = Math.max(reserved[id] ?? 0, needed[id]);
    }
  }
  return reserved;
}
