import { getCareerDeckCards } from "@/career/getCareerDeckCards";
import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { isEggCard, EGG_TARGET, MAIN_TARGET } from "@/screens/deckCounts";
import { sharedCardNumberCount } from "@aegis/shared/cards/sharedCardNumbers";
import { formatCardViolation, formatCopyLimit, formatPairViolations, type DeckFormat } from "@aegis/shared/deckFormat";
import type { CareerMissingCounts } from "@/career/decks/CareerMissingCounts";

type Params = {
  cardId: string;
  deck: Pick<CareerDeckSnapshot, "mainDeck" | "eggDeck">;
  owned: number;
  format: DeckFormat;
  missing: CareerMissingCounts;
};

export function getCareerDeckCraftLimit({ cardId, deck, owned, format, missing }: Params): number {
  if (missing.craftable[cardId] || missing.unavailable[cardId]) {
    return owned + (missing.craftable[cardId] ?? 0);
  }
  const card = getCardDefinition(cardId);
  const cardIds = getCareerDeckCards(deck);
  if (
    !card ||
    formatCardViolation(cardId, format) ||
    formatPairViolations([...cardIds, cardId], format).some((pair) => pair.includes(cardId))
  ) {
    return 0;
  }
  const otherPrintings = cardIds.filter((id) => id !== cardId);
  const limit = formatCopyLimit(cardId, format) - sharedCardNumberCount(otherPrintings, cardId);
  const placed = cardIds.length - otherPrintings.length;
  const free = isEggCard(card) ? EGG_TARGET - deck.eggDeck.length : MAIN_TARGET - deck.mainDeck.length;
  return Math.max(0, Math.min(limit, placed + free));
}
