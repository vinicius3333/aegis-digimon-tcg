import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { isSameCareerDeck } from "@aegis/shared/career/isSameCareerDeck";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { countCareerCards } from "#api/career/countCareerCards";

type Params = { target: CareerCollection; source: CareerCollection; loan?: CareerCollection };

export function mergeCareerCollections({ target, source, loan }: Params): CareerCollection {
  const borrowed = loan?.decks[0];
  const earned = addCareerCounts({
    counts: source.cards,
    added: Object.fromEntries(Object.entries(loan?.cards ?? {}).map(([id, count]) => [id, -count])),
  });
  const cards = addCareerCounts({ counts: target.cards, added: earned });
  const decks = [...target.decks];
  for (const deck of source.decks) {
    if (decks.length >= careerDeckLimits.decksPerCollection) {
      break;
    }
    if (borrowed && deck.id === borrowed.id && isSameCareerDeck({ first: deck, second: borrowed })) {
      continue;
    }
    if (decks.some((existing) => isSameCareerDeck({ first: deck, second: existing }))) {
      continue;
    }
    const needed = countCareerCards([...deck.mainDeck, ...deck.eggDeck]);
    if (Object.entries(needed).every(([id, amount]) => (cards[id] ?? 0) >= amount)) {
      decks.push(deck);
    }
  }
  return {
    cards,
    alternateArts: addCareerCounts({ counts: target.alternateArts ?? {}, added: source.alternateArts ?? {} }),
    packs: addCareerCounts({ counts: target.packs, added: source.packs }),
    decks,
  };
}
