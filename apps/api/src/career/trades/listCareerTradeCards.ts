import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import type { CareerTrader } from "#api/career/trades/CareerTrader";
import { getCareerSpareCopies } from "#api/career/trades/getCareerSpareCopies";

type Params = { giver: CareerTrader; receiver: CareerTrader };

export function listCareerTradeCards({ giver, receiver }: Params): CareerCounts {
  const receivable = getCareerCraftableCards(receiver);
  return Object.fromEntries(
    Object.entries(getCareerSpareCopies(giver.collection)).filter(
      ([printingId]) =>
        receivable.has(getCareerBaseCardId(printingId)) &&
        getCareerDismantleValue({ cardId: printingId }) !== undefined,
    ),
  );
}
