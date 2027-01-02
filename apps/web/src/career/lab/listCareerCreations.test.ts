import { expect, it } from "vitest";
import { listCareerCreations } from "@/career/lab/listCareerCreations";

it("offers promos until the player has a full set of copies", () => {
  const params = { victories: [], starters: [], data: 200 };
  const available = listCareerCreations({ ...params, owned: { "P-001": 3 } });
  expect(available.find(({ card }) => card.cardId === "P-001")?.cost).toBe(200);
  const full = listCareerCreations({ ...params, owned: { "P-001": 4 } });
  expect(full.some(({ card }) => card.cardId === "P-001")).toBe(false);
});

it("starts with the best missing card that the player can pay for", () => {
  const creations = listCareerCreations({ owned: { "ST1-02": 1 }, victories: [], starters: ["agumon"], data: 200 });
  const affordable = creations.filter(({ cost }) => cost <= 200);
  expect(creations[0]!.cost).toBe(200);
  expect(creations.findIndex(({ cost }) => cost > 200)).toBe(
    affordable.filter(({ card }) => card.cardId !== "ST1-02").length,
  );
  expect(creations.at(-1)!.card.cardId).toBe("ST1-02");
});

it("leaves out a card once the player owns every copy a deck can hold", () => {
  const creations = listCareerCreations({ owned: { "ST1-02": 4 }, victories: [], starters: ["agumon"], data: 0 });
  expect(creations.some(({ card }) => card.cardId === "ST1-02")).toBe(false);
});
