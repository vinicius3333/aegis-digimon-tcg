import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import type { CareerTradeCard } from "@/career/friends/CareerTradeCard";

export function listCareerTradeCards(counts: CareerCounts): CareerTradeCard[] {
  return Object.entries(counts)
    .flatMap(([printingId, copies]) => {
      const card = getCardDefinition(getCareerBaseCardId(printingId));
      const value = getCareerDismantleValue({ cardId: printingId });
      return card && value !== undefined && copies > 0 ? [{ printingId, card, copies, value }] : [];
    })
    .sort((a, b) => b.value - a.value || a.printingId.localeCompare(b.printingId));
}
