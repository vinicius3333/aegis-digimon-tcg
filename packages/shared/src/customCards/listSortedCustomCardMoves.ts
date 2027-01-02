import type { CustomCardFacts } from "#shared/customCards/CustomCardFacts";
import type { CustomCardMove } from "#shared/customCards/CustomCardMove";
import type { CustomSetCard } from "#shared/customCards/CustomSetContracts";
import { getCustomCardColorRank } from "#shared/customCards/getCustomCardColorRank";
import { getCustomCardKindRank } from "#shared/customCards/getCustomCardKindRank";

type Card = Pick<CustomSetCard, "cardNumber" | "facts">;

const nameCollator = new Intl.Collator("en", { numeric: true });

export function listSortedCustomCardMoves(cards: readonly Card[]): CustomCardMove[] {
  return [...cards]
    .sort(compareCards)
    .map(({ cardNumber }, index) => ({ from: cardNumber, to: index + 1 }))
    .filter(({ from, to }) => from !== to);
}

function compareCards(first: Card, second: Card): number {
  const secondRanks = getRanks(second.facts);
  const difference = getRanks(first.facts)
    .map((rank, index) => rank - secondRanks[index]!)
    .find((value) => value !== 0);
  return (
    difference ?? (nameCollator.compare(first.facts.name, second.facts.name) || first.cardNumber - second.cardNumber)
  );
}

function getRanks({ isToken, kind, colors, level = 0 }: CustomCardFacts): number[] {
  return [Number(isToken === true), getCustomCardKindRank(kind), getCustomCardColorRank(colors), level];
}
