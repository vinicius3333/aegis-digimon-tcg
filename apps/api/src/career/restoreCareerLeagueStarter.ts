import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { isSameCareerDeck } from "@aegis/shared/career/isSameCareerDeck";
import { createCareerStarterCollection } from "#api/career/createCareerStarterCollection";

type Params = { collection: CareerCollection; joinedAt: number };

export function restoreCareerLeagueStarter({ collection, joinedAt }: Params): CareerCollection {
  const original = collection.decks.find(({ updatedAt }) => updatedAt === joinedAt);
  if (!original) {
    return collection;
  }
  const params = { starter: CareerStarter.GABUMON, deckId: original.id, now: joinedAt };
  const previous = createCareerStarterCollection(params);
  if (!isSameCareerDeck({ first: original, second: previous.decks[0]! })) {
    return collection;
  }
  const current = createCareerStarterCollection({ ...params, scope: CareerScope.LEAGUE.value });
  const cards = { ...collection.cards };
  for (const [id, count] of Object.entries(current.cards)) {
    const extra = count - (previous.cards[id] ?? 0);
    if (extra > 0) {
      cards[id] = (cards[id] ?? 0) + extra;
    }
  }
  const decks = collection.decks.map((deck) => (deck.id === original.id ? current.decks[0]! : deck));
  return { ...collection, cards, decks };
}
