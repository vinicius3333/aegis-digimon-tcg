import { CareerDeckProblem } from "#shared/career/CareerDeckProblem";
import type { DeckFormat } from "#shared/deckFormat";
import { deckLegality, EGG_DECK_TARGET, MAIN_DECK_TARGET, type DeckCards } from "#shared/decks/legality";

type Params = { deck: DeckCards; owned: Readonly<Record<string, number>>; format: DeckFormat };

type Result = { problem: CareerDeckProblem; cardIds: string[] };

function countCards(deck: DeckCards): Map<string, number> {
  const counts = new Map<string, number>();
  for (const cardId of [...deck.mainDeck, ...deck.eggDeck]) {
    counts.set(cardId, (counts.get(cardId) ?? 0) + 1);
  }
  return counts;
}

export function getCareerDeckProblem({ deck, owned, format }: Params): Result | undefined {
  const missing = [...countCards(deck)].filter(([cardId, count]) => count > (owned[cardId] ?? 0));
  if (missing.length > 0) {
    return { problem: CareerDeckProblem.MISSING_CARDS.value, cardIds: missing.map(([cardId]) => cardId) };
  }
  const legality = deckLegality(deck, { format });
  if (legality.legal) {
    return undefined;
  }
  const restricted = [...legality.banViolations.map(([cardId]) => cardId), ...legality.pairViolations.flat()];
  if (restricted.length > 0) {
    return { problem: CareerDeckProblem.BANNED.value, cardIds: restricted };
  }
  if (legality.formatViolations.length > 0) {
    return {
      problem: CareerDeckProblem.OUTSIDE_POOL.value,
      cardIds: legality.formatViolations.map((violation) => violation.split(" ")[0]!),
    };
  }
  if (deck.mainDeck.length !== MAIN_DECK_TARGET || deck.eggDeck.length > EGG_DECK_TARGET) {
    return { problem: CareerDeckProblem.WRONG_SIZE.value, cardIds: [] };
  }
  return { problem: CareerDeckProblem.OUTSIDE_POOL.value, cardIds: legality.unknownCards };
}
