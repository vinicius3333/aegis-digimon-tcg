import { expect, it } from "vitest";
import { fillCareerDeck } from "@/career/decks/fillCareerDeck";

it("takes the owned part of a list, up to the owned copies", () => {
  const cardIds = [...Array<string>(4).fill("BT1-009"), ...Array<string>(2).fill("BT1-010"), "BT1-001", "BT1-001"];
  const deck = fillCareerDeck({ cardIds, owned: { "BT1-009": 3, "BT1-001": 1 }, format: "BT4" });
  expect(deck).toEqual({ mainDeck: Array<string>(3).fill("BT1-009"), eggDeck: ["BT1-001"] });
});

it("stops at the copy limit of the format", () => {
  const params = { cardIds: Array<string>(4).fill("BT2-047"), owned: { "BT2-047": 4 } };
  expect(fillCareerDeck({ ...params, format: "BT4" }).mainDeck).toHaveLength(1);
});

it("counts printings that share a card number as one card", () => {
  const params = {
    cardIds: [...Array<string>(4).fill("P-009"), ...Array<string>(4).fill("RB1-004")],
    owned: { "P-009": 2, "RB1-004": 4 },
  };
  expect(fillCareerDeck({ ...params, format: "standard" }).mainDeck).toEqual([
    ...Array<string>(2).fill("P-009"),
    ...Array<string>(2).fill("RB1-004"),
  ]);
});

it("leaves out banned cards, the second card of a banned pair and sets past the format", () => {
  const owned = { "BT5-109": 4, "EX2-007": 1, "EX7-064": 1 };
  const cardIds = ["BT5-109", "EX2-007", "EX7-064"];
  expect(fillCareerDeck({ cardIds, owned, format: "standard" })).toEqual({ mainDeck: [], eggDeck: ["EX2-007"] });
  expect(fillCareerDeck({ cardIds, owned, format: "BT4" }).mainDeck).toEqual([]);
});

it("holds at most 50 cards and 5 Digi-Eggs", () => {
  const mainIds = Array.from({ length: 14 }, (_, index) => `BT1-0${index + 10}`);
  const cardIds = [...mainIds, "BT1-001", "BT1-002"].flatMap((cardId) => Array<string>(4).fill(cardId));
  const owned = Object.fromEntries(cardIds.map((cardId) => [cardId, 4]));
  const { mainDeck, eggDeck } = fillCareerDeck({ cardIds, owned, format: "BT4" });
  expect([mainDeck.length, eggDeck.length]).toEqual([50, 5]);
});
