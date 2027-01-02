import { expect, it } from "vitest";
import { getCareerOddsRate } from "@/career/shop/getCareerOddsRate";

it.each([
  [7, { hits: 7, packs: 24 }],
  [6, { hits: 1, packs: 4 }],
  [0.5, { hits: 1, packs: 48 }],
  [2.5, { hits: 5, packs: 48 }],
])("turns %s hits per box into the smallest whole rate", (perBox, rate) => {
  expect(getCareerOddsRate({ perBox })).toEqual(rate);
});
