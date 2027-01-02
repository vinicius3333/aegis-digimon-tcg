import { expect, it } from "vitest";
import type { CustomCardFacts } from "#shared/customCards/CustomCardFacts";
import { listSortedCustomCardMoves } from "#shared/customCards/listSortedCustomCardMoves";
import { CardColor, CardKind } from "#shared/schema/enums";

function createCards(facts: readonly Partial<CustomCardFacts>[]) {
  return facts.map((changes, index) => ({
    cardNumber: index * 2 + 1,
    facts: {
      name: "Blipmon",
      kind: CardKind.Digimon,
      colors: [CardColor.Red],
      evoCosts: [],
      attributes: [],
      types: [],
      ...changes,
    },
  }));
}

it("orders cards like an official set and closes the gaps in their numbers", () => {
  const cards = createCards([
    { name: "Token", isToken: true },
    { name: "Option", kind: CardKind.Option },
    { name: "White Digimon", colors: [CardColor.White], level: 3 },
    { name: "Purple Digimon", colors: [CardColor.Purple, CardColor.Red], level: 3 },
    { name: "Black Digimon", colors: [CardColor.Black], level: 3 },
    { name: "Tamer", kind: CardKind.Tamer },
    { name: "Zeta", level: 4 },
    { name: "Alpha", level: 4 },
    { name: "Zeta", level: 3 },
    { name: "Digi-Egg", kind: CardKind.DigiEgg, colors: [CardColor.White], level: 2 },
  ]);
  const names = new Map(cards.map(({ cardNumber, facts }) => [cardNumber, `${facts.name} ${facts.level ?? "-"}`]));
  const moves = listSortedCustomCardMoves(cards);
  expect(moves.map(({ from }) => names.get(from))).toEqual([
    "Digi-Egg 2",
    "Zeta 3",
    "Alpha 4",
    "Zeta 4",
    "Black Digimon 3",
    "Purple Digimon 3",
    "White Digimon 3",
    "Tamer -",
    "Option -",
    "Token -",
  ]);
  expect(moves.map(({ to }) => to)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

it("moves nothing when the cards are in order", () => {
  const [first, second] = createCards([{}, {}]);
  expect(listSortedCustomCardMoves([{ ...second!, cardNumber: 2 }, first!])).toEqual([]);
});
