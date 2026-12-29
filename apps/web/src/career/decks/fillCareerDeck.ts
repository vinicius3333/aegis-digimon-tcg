import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { sharedCardNumberCount } from "@aegis/shared/cards/sharedCardNumbers";
import { formatCardViolation, formatCopyLimit, formatPairViolations, type DeckFormat } from "@aegis/shared/deckFormat";
import { EGG_TARGET, isEggCard, MAIN_TARGET } from "@/screens/deckCounts";

type FilledDeck = { mainDeck: string[]; eggDeck: string[] };

type Params = { cardIds: readonly string[]; owned: CareerCounts; format: DeckFormat };

export function fillCareerDeck({ cardIds, owned, format }: Params): FilledDeck {
  const mainDeck: string[] = [];
  const eggDeck: string[] = [];
  for (const cardId of cardIds) {
    const card = getCardDefinition(cardId);
    if (!card || !owned[cardId] || formatCardViolation(cardId, format)) {
      continue;
    }
    const [part, size] = isEggCard(card) ? [eggDeck, EGG_TARGET] : [mainDeck, MAIN_TARGET];
    const placed = [...mainDeck, ...eggDeck];
    const copies = part.filter((id) => id === cardId).length;
    const copyLimit = Math.min(card.maxCountInDeck, formatCopyLimit(cardId, format));
    if (
      part.length < size &&
      copies < owned[cardId] &&
      sharedCardNumberCount(placed, cardId) < copyLimit &&
      formatPairViolations([...placed, cardId], format).length === 0
    ) {
      part.push(cardId);
    }
  }
  return { mainDeck, eggDeck };
}
