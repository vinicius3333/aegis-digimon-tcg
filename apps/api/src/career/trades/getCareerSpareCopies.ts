import type { CareerCollection, CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import { getCareerReservedCopies } from "@aegis/shared/career/getCareerReservedCopies";

export function getCareerSpareCopies(collection: CareerCollection): CareerCounts {
  const reserved = getCareerReservedCopies(collection.decks);
  return Object.fromEntries(
    Object.entries(getCareerPrintings(collection))
      .map(([printingId, count]): [string, number] => {
        const cardId = getCareerBaseCardId(printingId);
        return [printingId, Math.min(count, (collection.cards[cardId] ?? 0) - (reserved[cardId] ?? 0))];
      })
      .filter(([, count]) => count > 0),
  );
}
