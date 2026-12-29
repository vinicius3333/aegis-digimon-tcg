import { expect, it } from "vitest";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { getCareerDeckCraftLimit } from "@/career/decks/getCareerDeckCraftLimit";

const options = {
  owned: 0,
  deck: { mainDeck: [], eggDeck: [] },
  format: CareerLeagueBand.STANDARD.value,
  missing: { craftable: {}, unavailable: {}, hasRestrictions: false },
};

it("respects shared card numbers, banned pairs, and the current copy limit outside an import", () => {
  expect(getCareerDeckCraftLimit({ ...options, cardId: "BT2-047" })).toBe(1);
  expect(
    getCareerDeckCraftLimit({
      ...options,
      cardId: "P-009",
      deck: { mainDeck: ["RB1-004", "RB1-004", "P-009"], eggDeck: [] },
    }),
  ).toBe(2);
  expect(getCareerDeckCraftLimit({ ...options, cardId: "EX7-064", deck: { mainDeck: [], eggDeck: ["EX2-007"] } })).toBe(
    0,
  );
  expect(getCareerDeckCraftLimit({ ...options, cardId: "EX13-010", format: "BT26" })).toBe(0);
});

it("adds only the copies included in the current batch price", () => {
  const cardId = "BT1-009";
  const missing = { ...options.missing, craftable: { [cardId]: 1 }, unavailable: { [cardId]: 1 } };
  expect(getCareerDeckCraftLimit({ ...options, cardId, missing, owned: 1 })).toBe(2);
  expect(getCareerDeckCraftLimit({ ...options, cardId, missing: { ...missing, craftable: {} }, owned: 2 })).toBe(2);
});

it("limits new copies to the space left in the matching deck section", () => {
  const mainDeck = Array<string>(49).fill("BT1-010");
  const eggDeck = Array<string>(5).fill("BT1-001");
  const cardId = "BT1-009";
  const deck = { mainDeck, eggDeck };
  expect(getCareerDeckCraftLimit({ ...options, deck, cardId })).toBe(1);
  expect(getCareerDeckCraftLimit({ ...options, deck, cardId: "BT1-002" })).toBe(0);
  mainDeck.push("BT1-010");
  eggDeck.pop();
  expect(getCareerDeckCraftLimit({ ...options, deck, cardId })).toBe(0);
  expect(getCareerDeckCraftLimit({ ...options, deck, cardId: "BT1-002" })).toBe(1);
  mainDeck[0] = cardId;
  expect(getCareerDeckCraftLimit({ ...options, deck, cardId, owned: 1 })).toBe(1);
  const missing = { ...options.missing, craftable: { [cardId]: 1 } };
  expect(getCareerDeckCraftLimit({ ...options, deck, cardId, missing })).toBe(1);
});
