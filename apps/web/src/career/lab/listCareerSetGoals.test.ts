import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { expect, it } from "vitest";
import { listCareerSetGoals } from "@/career/lab/listCareerSetGoals";

const params = { starters: [], victories: [], owned: {}, copies: 1 };

it("groups only unlocked cards by their printed set, including promos and acquired starters", () => {
  const goals = listCareerSetGoals(params);
  expect(goals.find(({ set }) => set === "P")!.cards["P-001"]).toBe(1);
  expect(goals.some(({ set }) => set === "BT6" || set === "ST1")).toBe(false);
  const withStarter = listCareerSetGoals({ ...params, starters: [CareerStarter.AGUMON.value] });
  expect(withStarter.find(({ set }) => set === "ST1")!.cards["ST1-02"]).toBe(1);
});

it("counts missing copies only and caps progress per card, including when the target changes", () => {
  const bt1 = listCareerSetGoals(params).find(({ set }) => set === "BT1")!;
  const owned = { ...bt1.cards, "BT1-009": 2, "BT1-010": 8 };
  const goals = listCareerSetGoals({ ...params, owned });
  expect(goals.find(({ set }) => set === "BT1")).toMatchObject({ cost: 0, missing: 0, cards: {} });
  const two = listCareerSetGoals({ ...params, owned, copies: 2 }).find(({ set }) => set === "BT1")!;
  expect(two.missing).toBe(bt1.total - 2);
  expect(two.total).toBe(bt1.total * 2);
  expect(two.cost).toBe(
    bt1.cost - getCareerCraftCost({ cardId: "BT1-009" })! - getCareerCraftCost({ cardId: "BT1-010" })!,
  );
  expect(two.cards["BT1-009"]).toBeUndefined();
  expect(two.cards["BT1-010"]).toBeUndefined();
  const four = listCareerSetGoals({ ...params, owned, copies: 4 }).find(({ set }) => set === "BT1")!;
  expect(four.cards["BT1-009"]).toBe(2);
  expect(four.cards["BT1-010"]).toBeUndefined();
});
