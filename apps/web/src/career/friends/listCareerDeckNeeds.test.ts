import { expect, it } from "vitest";
import { listCareerDeckNeeds } from "@/career/friends/listCareerDeckNeeds";

it("lists the cards of the player's decks that still have room for another copy", () => {
  const deck = { id: "deck", name: "Red", mainDeck: ["ST1-03", "ST1-11"], eggDeck: ["ST1-01"], updatedAt: 0 };
  const cards = { "ST1-01": 4, "ST1-03": 4, "ST1-11": 2, "ST2-03": 1 };
  expect([...listCareerDeckNeeds({ collection: { cards, packs: {}, decks: [deck] } })]).toEqual(["ST1-11"]);
  expect(listCareerDeckNeeds({ collection: { cards, packs: {}, decks: [] } }).size).toBe(0);
});
