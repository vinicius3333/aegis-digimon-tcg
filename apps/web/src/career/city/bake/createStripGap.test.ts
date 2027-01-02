import { expect, it } from "vitest";
import { createStripGap } from "@/career/city/bake/createStripGap";

it("measures from the edge of the nearest strip or round pad", () => {
  const getGap = createStripGap([
    {
      points: [
        [0, 0],
        [0, 10],
      ],
      halfWidth: 1,
    },
    { points: [[6, 0]], halfWidth: 2 },
  ]);
  expect(getGap(2, 5)).toBeCloseTo(1);
  expect(getGap(0, 5)).toBeCloseTo(-1);
  expect(getGap(6, 3)).toBeCloseTo(1);
});
