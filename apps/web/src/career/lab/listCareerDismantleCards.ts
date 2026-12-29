import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import { getCareerReservedCopies } from "@aegis/shared/career/getCareerReservedCopies";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CardDefinition } from "@aegis/shared/cards/types";

export type CareerDismantleCard = {
  card: CardDefinition;
  printingId: string;
  owned: number;
  free: number;
  value: number;
};

export function listCareerDismantleCards(collection: CareerCollection): CareerDismantleCard[] {
  const reserved = getCareerReservedCopies(collection.decks);
  const cards: CareerDismantleCard[] = [];
  for (const [printingId, owned] of Object.entries(getCareerPrintings(collection))) {
    const cardId = getCareerBaseCardId(printingId);
    const card = getCardDefinition(cardId);
    const value = getCareerDismantleValue({ cardId: printingId });
    if (card && owned > 0 && value !== undefined) {
      const free = Math.max(0, (collection.cards[cardId] ?? 0) - (reserved[cardId] ?? 0));
      cards.push({ card, printingId, owned, free, value });
    }
  }
  return cards.sort(
    (a, b) => Number(!a.free) - Number(!b.free) || b.owned - a.owned || a.printingId.localeCompare(b.printingId),
  );
}
