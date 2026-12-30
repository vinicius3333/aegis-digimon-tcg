import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import { CareerError } from "#api/career/CareerError";
import type { CareerTrader } from "#api/career/trades/CareerTrader";
import { getCareerSpareCopies } from "#api/career/trades/getCareerSpareCopies";

type Params = { sender: CareerTrader; recipient: CareerTrader; senderCard: string; recipientCard: string };

export function requireCareerSwap({ sender, recipient, senderCard, recipientCard }: Params): void {
  const value = getCareerDismantleValue({ cardId: senderCard });
  if (
    senderCard === recipientCard ||
    value === undefined ||
    value !== getCareerDismantleValue({ cardId: recipientCard })
  ) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  for (const { giver, receiver, printingId } of [
    { giver: sender, receiver: recipient, printingId: senderCard },
    { giver: recipient, receiver: sender, printingId: recipientCard },
  ]) {
    if (!getCareerCraftableCards(receiver).has(getCareerBaseCardId(printingId))) {
      throw new CareerError(CareerErrorCode.LOCKED.value);
    }
    if (!Object.hasOwn(getCareerSpareCopies(giver.collection), printingId)) {
      throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
    }
  }
}
