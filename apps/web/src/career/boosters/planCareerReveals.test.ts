import { getCardDefinition } from "@aegis/shared/cards/registry";
import { describe, expect, it } from "vitest";
import { planCareerReveals } from "@/career/boosters/planCareerReveals";

const common = getCardDefinition("BT1-010")!;
const superRare = getCardDefinition("BT1-084")!;
const secret = { ...superRare, cardId: "BT1-115", rarity: "SEC" };
const alternate = { ...common, artId: "BT1-010_P9" };

describe("planCareerReveals", () => {
  it("turns every card of a single pack in its own order", () => {
    const [reveal] = planCareerReveals([{ productId: "BT-01", packs: [[common, superRare]] }]);
    expect(reveal).toMatchObject({ cards: [common, superRare], revealCount: 2, special: superRare });
  });

  it("shows only the special cards of a batch, best one last", () => {
    const packs = [
      [common, alternate],
      [secret, superRare],
    ];
    const [reveal] = planCareerReveals([{ productId: "BT-01", packs }]);
    expect(reveal!.cards.slice(0, reveal!.revealCount)).toEqual([superRare, secret, alternate]);
    expect(reveal!.special).toBe(alternate);
  });

  it("limits a large batch to its eight best cards and skips a set without special cards", () => {
    const [many, none] = planCareerReveals([
      { productId: "BT-01", packs: [[secret, ...Array.from({ length: 11 }, () => superRare)]] },
      { productId: "BT-02", packs: [[common]] },
    ]);
    expect(many!.revealCount).toBe(8);
    expect(many!.cards[7]).toBe(secret);
    expect(none!.revealCount).toBe(0);
  });
});
