import { describe, expect, it } from "vitest";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { getTrailRegionPair } from "@/career/journey/trail/getTrailRegionPair";

describe("getTrailRegionPair", () => {
  const layout = careerTrailLayout;
  const drill = layout.regions[1]!;

  it("keeps the region behind while its end is still in view", () => {
    expect(getTrailRegionPair({ layout, stopIndex: drill.firstStop })).toEqual(["drill-tunnel", "native-forest"]);
  });

  it("asks for the region ahead before the player reaches the border", () => {
    expect(getTrailRegionPair({ layout, stopIndex: drill.lastStop })).toEqual(["drill-tunnel", "great-canyon"]);
  });

  it("never asks for more than two regions and stays on the trail at both ends", () => {
    for (const stop of layout.stops) {
      expect(new Set(getTrailRegionPair({ layout, stopIndex: stop.index })).size).toBe(2);
    }
    expect(getTrailRegionPair({ layout, stopIndex: 0 })).toEqual(["native-forest", "drill-tunnel"]);
    expect(getTrailRegionPair({ layout, stopIndex: layout.stops.length - 1 })[1]).toBe("gear-savanna");
  });
});
