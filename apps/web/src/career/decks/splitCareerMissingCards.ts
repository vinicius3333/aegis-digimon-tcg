import { getCareerDeckCards } from "@/career/getCareerDeckCards";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { CareerMissingCounts } from "@/career/decks/CareerMissingCounts";
import { fillCareerDeck } from "@/career/decks/fillCareerDeck";
import { expand, toCountMap, total } from "@/screens/deckCounts";

type Params = {
  cardIds: readonly string[];
  owned: CareerCounts;
  craftable: ReadonlySet<string>;
  format: DeckFormat;
};

export function splitCareerMissingCards({ cardIds, owned, craftable, format }: Params): CareerMissingCounts {
  const wanted = toCountMap(cardIds);
  const missing = subtract({ from: wanted, counts: owned });
  const placedIds = getCareerDeckCards(fillCareerDeck({ cardIds, owned, format }));
  const hasRestrictions = placedIds.length + total(missing) < cardIds.length;
  const available = Object.fromEntries(Object.entries(missing).filter(([cardId]) => craftable.has(cardId)));
  if (!Object.keys(available).length) {
    return { craftable: {}, unavailable: missing, hasRestrictions };
  }
  const complete = fillCareerDeck({
    cardIds: [...placedIds, ...expand(available)],
    owned: wanted,
    format,
  });
  const reachable = toCountMap(getCareerDeckCards(complete));
  const toCreate = subtract({ from: reachable, counts: owned });
  return {
    craftable: toCreate,
    unavailable: subtract({ from: missing, counts: toCreate }),
    hasRestrictions,
  };
}

type SubtractParams = { from: CareerCounts; counts: CareerCounts };

function subtract({ from, counts }: SubtractParams): CareerCounts {
  return Object.fromEntries(
    Object.entries(from)
      .map(([cardId, count]) => [cardId, count - (counts[cardId] ?? 0)] as const)
      .filter(([, count]) => count > 0),
  );
}
