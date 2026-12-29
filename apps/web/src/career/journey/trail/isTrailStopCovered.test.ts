import { describe, expect, it } from "vitest";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { isTrailStopCovered } from "@/career/journey/trail/isTrailStopCovered";

const layout = careerTrailLayout;
const neighbours = layout.stops
  .slice(1)
  .filter((stop) => stop.regionIndex === layout.stops[stop.index - 1]!.regionIndex);

describe("isTrailStopCovered", () => {
  it("keeps the rival before the chosen one in view on a tall phone", () => {
    for (const { index } of neighbours) {
      const stop = layout.stops[index - 1]!;
      expect(isTrailStopCovered({ layout, stop, selectedIndex: index, width: 412, height: 915 })).toBe(false);
    }
  });

  it("puts away the rivals under the panel on a small phone", () => {
    for (const { index } of neighbours) {
      const stop = layout.stops[index - 1]!;
      expect(isTrailStopCovered({ layout, stop, selectedIndex: index, width: 320, height: 568 })).toBe(true);
    }
  });

  it("keeps every rival on a wide screen", () => {
    for (const stop of layout.stops) {
      expect(isTrailStopCovered({ layout, stop, selectedIndex: 9, width: 1280, height: 800 })).toBe(false);
    }
  });
});
