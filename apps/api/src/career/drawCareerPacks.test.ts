import { CareerScope } from "@aegis/shared/career/CareerScope";
import { getCareerPackPool } from "@aegis/shared/career/getCareerPackPool";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { describe, expect, it } from "vitest";
import { drawCareerPacks } from "#api/career/drawCareerPacks";

const productId = "BT4";
const options = { productId, random: () => 0.3, amount: 2, owned: {}, scope: CareerScope.JOURNEY.value };
const pool = getCareerPackPool(findBoosterProduct(productId)!);

describe("Journey pack priorities", () => {
  it("prefers missing cards across a whole batch without changing slots or Ranked packs", () => {
    const [first, second] = drawCareerPacks(options);
    const [ranked, repeat] = drawCareerPacks({ ...options, scope: CareerScope.LEAGUE.value });
    expect(first).toEqual(ranked);
    expect(repeat).toEqual(ranked);
    expect(second!.map((card) => card.rarity)).toEqual(first!.map((card) => card.rarity));
    const ids = [...first!, ...second!].map((card) => card.cardId);
    expect(new Set(ids).size).toBe(24);
  });

  it("keeps alternate art pulls even on repeats", () => {
    const packs = drawCareerPacks({ ...options, random: () => 0, owned: { "BT4-011": 4 } });
    expect(packs.map((pack) => pack.at(-1)?.artId)).toEqual(["BT4-011_P1", "BT4-011_P1"]);
  });

  it("can still use a displaced card instead of a fifth copy later in the pack", () => {
    const [original] = drawCareerPacks({ ...options, amount: 1 });
    const first = original![0]!;
    const missing = pool.find(
      (card) => !card.artId && card.rarity === first.rarity && !original!.some((pull) => pull.cardId === card.cardId),
    )!;
    const owned = Object.fromEntries(pool.map((card) => [card.cardId, card.maxCountInDeck]));
    owned[first.cardId] = 1;
    owned[missing.cardId] = 0;
    const [pack] = drawCareerPacks({ ...options, amount: 1, owned });
    expect(pack![0]!.cardId).toBe(missing.cardId);
    expect(pack!.slice(1).map(({ cardId }) => cardId)).toContain(first.cardId);
    expect(new Set(pack!.map(({ cardId }) => cardId)).size).toBe(pack!.length);
  });

  it("finds the last useful copy of a rarity and allows extras when the pool is full", () => {
    const owned = Object.fromEntries(pool.map((card) => [card.cardId, card.maxCountInDeck]));
    const [full] = drawCareerPacks({ ...options, owned, amount: 1 });
    const [original] = drawCareerPacks({ ...options, amount: 1 });
    expect(full).toEqual(original);
    const wanted = pool.find(
      (card) => !card.artId && card.rarity === full![0]!.rarity && !full!.some((pull) => pull.cardId === card.cardId),
    )!;
    owned[wanted.cardId] = wanted.maxCountInDeck - 1;
    const packs = drawCareerPacks({ ...options, owned });
    expect(packs[0]!.map((card) => card.cardId)).toContain(wanted.cardId);
    expect(packs[1]).toEqual(original);
    expect(owned[wanted.cardId]).toBe(wanted.maxCountInDeck - 1);
  });
});
