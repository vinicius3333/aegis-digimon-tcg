import { expect, it } from "vitest";
import { listCareerHeaps } from "@/career/lab/listCareerHeaps";

const deck = { id: "one", name: "Red", mainDeck: ["ST1-02", "ST1-02"], eggDeck: ["ST1-01"], updatedAt: 0 };

it("offers copies past the fourth and the cards that no deck uses, without counting a copy twice", () => {
  const heaps = listCareerHeaps({
    owned: { "ST1-01": 4, "ST1-02": 6, "ST1-16": 1, "ST2-03": 5, "BT1-010": 0 },
    decks: [deck],
  });
  expect(heaps.map(({ id, cards }) => ({ id, cards }))).toEqual([
    { id: "spare", cards: { "ST1-02": 2, "ST2-03": 1 } },
    { id: "Red", cards: { "ST1-16": 1 } },
    { id: "Blue", cards: { "ST2-03": 4 } },
  ]);
  expect(heaps[0]!.count).toBe(3);
});

it("is empty when every card is in use", () => {
  expect(listCareerHeaps({ owned: { "ST1-01": 4, "ST1-02": 4 }, decks: [deck] })).toEqual([]);
});

it("limits batches to unselected normal copies while counting all artwork toward the playset", () => {
  const heaps = listCareerHeaps({
    owned: { "ST1-02": 6, "BT4-011": 6, "BT5-019": 2 },
    alternateArts: { "BT4-011_P1": 2, "BT5-019_P1": 2 },
    selected: { "ST1-02": 1, "BT4-011_P1": 1 },
    decks: [deck],
  });
  expect(heaps.map(({ cards }) => cards)).toEqual([{ "ST1-02": 1, "BT4-011": 1 }, { "BT4-011": 3 }]);
});
