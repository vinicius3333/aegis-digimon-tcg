import { getCareerOpenStarters } from "#shared/career/getCareerOpenStarters";
import { getCareerOpenProducts } from "#shared/career/getCareerOpenProducts";
import { allCards } from "#shared/cards/registry";
import { formatCardViolation } from "#shared/deckFormat";
import { CareerShopStarter } from "#shared/career/CareerShopStarter";
import { expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { careerRegions } from "#shared/career/careerRegions";
import { getCareerCraftableCards } from "#shared/career/getCareerCraftableCards";
import { getCareerCraftCost } from "#shared/career/getCareerCraftCost";
import { getCareerDismantleValue } from "#shared/career/getCareerDismantleValue";

it("unlocks promos through the newest open booster, including promos absent from every pack", () => {
  const victories = careerRegions.flatMap((region) => region.foes.map((foe) => foe.id));
  const throughEx9 = getCareerCraftableCards({ victories, starters: [] });
  expect(throughEx9.has("P-001")).toBe(true);
  expect(throughEx9.has("P-105")).toBe(true);
  expect(throughEx9.has("LM-041")).toBe(true);
  expect(throughEx9.has("P-182")).toBe(false);
  expect(getCareerCraftableCards({ victories: [...victories, "omnimon"], starters: [] }).has("P-182")).toBe(true);
});

it("unlocks starter bonus cards for crafting only after their starter is acquired", () => {
  const victories = careerAreas.flatMap((region) => region.foes.map((foe) => foe.id));
  const before = getCareerCraftableCards({ victories, starters: [] });
  const withSt17 = getCareerCraftableCards({ victories, starters: [CareerShopStarter.ST17.value] });
  const withSt22 = getCareerCraftableCards({ victories, starters: [CareerShopStarter.ST22.value] });
  expect(before.has("ST17-13")).toBe(false);
  expect(withSt17.has("ST17-13")).toBe(true);
  for (const cardId of ["ST22-12", "ST22-13", "ST22-14"]) {
    expect(withSt17.has(cardId)).toBe(false);
    expect(withSt22.has(cardId)).toBe(true);
  }
});

it("prices promo rarity like a rare and preserves the printed cost for SR promos", () => {
  expect(getCareerCraftCost({ cardId: "P-001" })).toBe(200);
  expect(getCareerDismantleValue({ cardId: "P-001" })).toBe(100);
  expect(getCareerCraftCost({ cardId: "P-035" })).toBe(800);
  const before = getCareerCraftableCards({ victories: [], starters: [] });
  const after = getCareerCraftableCards({ victories: careerRegions[0]!.foes.map((foe) => foe.id), starters: [] });
  expect(before.has("P-035")).toBe(false);
  expect(after.has("P-035")).toBe(true);
  expect(after.has("P-105")).toBe(false);
});

it("keeps released cards and starters available when their final booster has no sealed contents yet", () => {
  const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
  const asOf = "2026-12-11";
  const open = getCareerOpenStarters({ victories, asOf });
  expect(open.slice(0, 2).map(({ value }) => value)).toEqual([
    CareerShopStarter.ST26.value,
    CareerShopStarter.ST25.value,
  ]);
  const starters = open.map(({ value }) => value);
  const collection = getCareerCraftableCards({ victories, starters, asOf });
  const absent = allCards().filter(
    (card) =>
      !formatCardViolation(card.cardId, "BT27") &&
      getCareerCraftCost({ cardId: card.cardId }) !== undefined &&
      !collection.has(card.cardId),
  );
  expect(absent.map(({ cardId }) => cardId)).toEqual([]);
  expect(collection.has("BD01-01")).toBe(false);
  expect(collection.has("P-251")).toBe(false);
  expect(collection.has("EX14-001")).toBe(false);
  expect(getCareerOpenProducts({ victories, asOf })).not.toContain("BT27");
  const beforeBuying = getCareerCraftableCards({ victories, starters: [], asOf });
  for (const id of ["BT27-002", "LM-063", "LM-068"]) {
    expect(beforeBuying.has(id)).toBe(true);
  }
  for (const id of ["ST25-01", "ST26-01", "ED01-01", "SD02-02"]) {
    expect(beforeBuying.has(id)).toBe(false);
  }
});

it("requires both a released product and the final victory to access the final set", () => {
  const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
  for (const progress of [
    { victories, asOf: "2026-12-10" },
    { victories: victories.slice(0, -1), asOf: "2026-12-11" },
    { victories: [...victories.filter((id) => id !== "etemon"), "susanoomon"], asOf: "2026-12-11" },
  ]) {
    const cards = getCareerCraftableCards({ ...progress, starters: [] });
    expect(cards.has("BT27-002")).toBe(false);
    expect(cards.has("LM-063")).toBe(false);
    expect(getCareerOpenStarters(progress).some(({ value }) => value === CareerShopStarter.ST25.value)).toBe(false);
  }
});

it("withholds the last boosters until the optional region and Back Dimension are both complete", () => {
  const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
  const asOf = "2026-12-11";
  const incomplete = [...victories.filter((id) => id !== "etemon"), "susanoomon", "unknown"];
  expect(getCareerOpenProducts({ victories: incomplete, asOf })).not.toContain("EX13");
  expect(getCareerCraftableCards({ victories: incomplete, starters: [], asOf }).has("EX13-010")).toBe(false);
  expect(getCareerOpenProducts({ victories, asOf })).toContain("EX13");
});
