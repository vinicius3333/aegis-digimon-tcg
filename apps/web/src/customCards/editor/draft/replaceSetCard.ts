import type { CustomSetCard, OwnCustomSet } from "@aegis/shared/customCards/CustomSetContracts";

type Params = { set: OwnCustomSet; card: CustomSetCard; previousCardNumber?: number };

export function replaceSetCard({ set, card, previousCardNumber }: Params): OwnCustomSet {
  const others = set.cards.filter(
    ({ cardNumber }) => cardNumber !== card.cardNumber && cardNumber !== previousCardNumber,
  );
  const cards = [...others, card].sort((first, second) => first.cardNumber - second.cardNumber);
  const leavesPublishedNumber =
    set.latestBuild !== null && previousCardNumber !== undefined && previousCardNumber !== card.cardNumber;
  const retiredCardNumbers = [
    ...(set.retiredCardNumbers ?? []).filter((cardNumber) => cardNumber !== card.cardNumber),
    ...(leavesPublishedNumber ? [previousCardNumber] : []),
  ];
  return { ...set, cards, cardCount: cards.length, retiredCardNumbers };
}
