import { expect, it } from "vitest";
import { isSameCareerDeck } from "#shared/career/isSameCareerDeck";

const deck = { name: "Red", mainDeck: ["ST1-02", "ST1-03", "ST1-02"], eggDeck: ["ST1-01"] };

it("ignores the card order, which the editor changes when it groups copies", () => {
  expect(isSameCareerDeck({ first: deck, second: { ...deck, mainDeck: ["ST1-02", "ST1-02", "ST1-03"] } })).toBe(true);
});

it.each([
  ["name", { ...deck, name: "Blue" }],
  ["copies", { ...deck, mainDeck: ["ST1-02", "ST1-03", "ST1-03"] }],
  ["Digi-Eggs", { ...deck, eggDeck: [] }],
])("sees a change in the %s", (_, second) => {
  expect(isSameCareerDeck({ first: deck, second })).toBe(false);
});
