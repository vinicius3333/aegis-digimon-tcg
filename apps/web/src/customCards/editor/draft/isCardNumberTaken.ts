import type { OwnCustomSet } from "@aegis/shared/customCards/CustomSetContracts";

type Params = {
  set: Pick<OwnCustomSet, "cards">;
  cardNumber: number;
  ownNumber: number | undefined;
};

export function isCardNumberTaken({ set, cardNumber, ownNumber }: Params): boolean {
  return cardNumber !== ownNumber && set.cards.some((card) => card.cardNumber === cardNumber);
}
