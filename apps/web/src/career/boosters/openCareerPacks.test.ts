import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CareerState } from "@aegis/shared/career/CareerContracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openCareerPacks } from "@/career/boosters/openCareerPacks";
import { careerApi } from "@/career/careerApi";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

const pack = [getCardDefinition("BT4-001")!];

type FakeParams = { failAt?: number };

function fakeOpenings({ failAt }: FakeParams = {}) {
  let count = 0;
  return vi.spyOn(careerApi, "openPacks").mockImplementation(async ({ amount }: CareerPackOrder) => {
    count += 1;
    if (count === failAt) {
      throw new Error("offline");
    }
    return { state: { count } as unknown as CareerState, packs: Array.from({ length: amount }, () => pack) };
  });
}

afterEach(() => vi.restoreAllMocks());

describe("openCareerPacks", () => {
  it("opens every set in requests of ten packs at most and keeps the last state", async () => {
    const openPacks = fakeOpenings();
    const result = await openCareerPacks([
      { productId: "BT5", amount: 23 },
      { productId: "BT4", amount: 2 },
    ]);
    expect(openPacks.mock.calls.map(([order]) => order)).toEqual([
      { productId: "BT5", amount: 10 },
      { productId: "BT5", amount: 10 },
      { productId: "BT5", amount: 3 },
      { productId: "BT4", amount: 2 },
    ]);
    expect(result.lots.map(({ productId, packs }) => [productId, packs.length])).toEqual([
      ["BT5", 23],
      ["BT4", 2],
    ]);
    expect(result).toMatchObject({ state: { count: 4 }, sealedCount: 0 });
  });

  it("shows what opened and counts what stayed sealed when a later request fails", async () => {
    const openPacks = fakeOpenings({ failAt: 2 });
    const result = await openCareerPacks([
      { productId: "BT5", amount: 15 },
      { productId: "BT4", amount: 2 },
    ]);
    expect(openPacks).toHaveBeenCalledTimes(2);
    expect(result.lots.map(({ productId, packs }) => [productId, packs.length])).toEqual([["BT5", 10]]);
    expect(result).toMatchObject({ state: { count: 1 }, sealedCount: 7 });
  });

  it("reports the failure when nothing opened", async () => {
    fakeOpenings({ failAt: 1 });
    await expect(openCareerPacks([{ productId: "BT5", amount: 1 }])).rejects.toThrow("offline");
  });
});
