import { expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { CareerShopStarter } from "#shared/career/CareerShopStarter";
import { getCareerOpenStarters } from "#shared/career/getCareerOpenStarters";
import { getCareerCraftableCards } from "#shared/career/getCareerCraftableCards";
import { getCardDefinition } from "#shared/cards/registry";

it("opens shop decks through the newest unlocked booster across Journey and Back Dimension", () => {
  const victories: string[] = [];
  expect(getCareerOpenStarters({ victories }).map(({ productId }) => productId)).toEqual([
    "ST6",
    "ST5",
    "ST4",
    "ST3",
    "ST2",
    "ST1",
  ]);
  const newest = careerAreas.map(({ foes }) => {
    victories.push(...foes.map(({ id }) => id));
    return getCareerOpenStarters({ victories })[0]?.productId;
  });
  expect(newest.slice(0, 8)).toEqual(["ST8", "ST10", "ST13", "ST14", "ST16", "ST17", "ST19", "ST21"]);
  expect(newest[11]).toBe("ST22");
  expect(newest[13]).toBe("ST24");
});

it("supplies complete lists without bonus cards and includes the featured card", () => {
  for (const starter of Object.values(CareerShopStarter)) {
    const { main, eggs } = starter;
    expect(main.reduce((total, [, count]) => total + count, 0)).toBe(50);
    expect(eggs.reduce((total, [, count]) => total + count, 0)).toBe(4);
    expect(main.map(([id]) => id)).toContain(starter.aceCardId);
    const cards = [...main, ...eggs];
    expect(new Set(cards.map(([id]) => id)).size).toBe(cards.length);
    for (const [id, count] of cards) {
      expect(getCardDefinition(id)?.maxCountInDeck).toBeGreaterThanOrEqual(count);
    }
  }
});

it("adds the purchased starter cards to the Lab", () => {
  expect(getCareerCraftableCards({ victories: [], starters: [] }).has("ST4-13")).toBe(false);
  expect(getCareerCraftableCards({ victories: [], starters: ["ST4"] }).has("ST4-13")).toBe(true);
});
