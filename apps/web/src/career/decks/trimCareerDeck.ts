import { getCardDefinition } from "@aegis/shared/cards/registry";
import { isDeckable } from "@/game/decks";
import { isEggCard } from "@/screens/deckCounts";

type TrimmedDeck = { mainDeck: string[]; eggDeck: string[] };

export function trimCareerDeck(cardIds: readonly string[]): TrimmedDeck {
  const mainDeck: string[] = [];
  const eggDeck: string[] = [];
  for (const cardId of cardIds) {
    const card = getCardDefinition(cardId);
    if (!card || !isDeckable(card)) {
      continue;
    }
    const part = isEggCard(card) ? eggDeck : mainDeck;
    part.push(cardId);
  }
  return { mainDeck, eggDeck };
}
