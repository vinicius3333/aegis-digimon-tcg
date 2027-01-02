import type { CardDefinition } from "@aegis/shared/cards/types";

type Params = { card: CardDefinition; query: string; getCardName: (cardId: string) => string };

export function matchesCareerCardQuery({ card, query, getCardName }: Params): boolean {
  const words = query.trim().toLocaleLowerCase();
  return [card.cardId, card.nameEn, getCardName(card.cardId)].some((text) => text.toLocaleLowerCase().includes(words));
}
