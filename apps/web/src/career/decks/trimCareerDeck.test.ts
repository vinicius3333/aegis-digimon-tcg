import { expect, it } from "vitest";
import { trimCareerDeck } from "@/career/decks/trimCareerDeck";

it("keeps the whole list, with the Digi-Eggs in their own deck", () => {
  const cardIds = [...Array<string>(4).fill("BT1-009"), "BT5-010", "BT1-001"];
  expect(trimCareerDeck(cardIds)).toEqual({
    mainDeck: [...Array<string>(4).fill("BT1-009"), "BT5-010"],
    eggDeck: ["BT1-001"],
  });
});

it("keeps the original counts across printings so the player chooses which copies to remove", () => {
  const cardIds = [...Array<string>(3).fill("P-009"), ...Array<string>(3).fill("RB1-004")];
  expect(trimCareerDeck(cardIds).mainDeck).toEqual(cardIds);
});

it("keeps banned cards, so the player sees why the deck cannot be saved", () => {
  expect(trimCareerDeck(Array<string>(4).fill("BT5-109")).mainDeck).toHaveLength(4);
});

it("discards unknown ids from stale account lists", () => {
  expect(trimCareerDeck(["unknown", "BT1-009"])).toEqual({ mainDeck: ["BT1-009"], eggDeck: [] });
});
