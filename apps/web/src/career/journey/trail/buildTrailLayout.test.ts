import { careerRegions } from "@aegis/shared/career/careerRegions";
import { describe, expect, it } from "vitest";
import { buildTrailLayout } from "@/career/journey/trail/buildTrailLayout";

describe("buildTrailLayout", () => {
  const layout = buildTrailLayout({ regions: careerRegions });

  it("places one stop for each rival in journey order", () => {
    expect(layout.stops.map((stop) => stop.foe.id)).toEqual(
      careerRegions.flatMap((region) => region.foes.map((foe) => foe.id)),
    );
    expect(layout.stops.map((stop) => stop.index)).toEqual(layout.stops.map((_, index) => index));
  });

  it("climbs away from the start with every stop", () => {
    for (const [index, stop] of layout.stops.slice(1).entries()) {
      const previous = layout.stops[index]!;
      expect(stop.distance).toBeGreaterThan(previous.distance);
      expect(stop.y).toBeGreaterThan(previous.y);
      expect(stop.z).toBeLessThan(previous.z);
    }
  });

  it("leaves a wider gap between two regions than inside one", () => {
    const forest = layout.regions[0]!;
    const inside = layout.stops[1]!.distance - layout.stops[0]!.distance;
    const between = layout.stops[forest.lastStop + 1]!.distance - layout.stops[forest.lastStop]!.distance;
    expect(between).toBeGreaterThan(inside);
  });

  it("covers the whole trail with region spans that touch", () => {
    expect(layout.regions[0]!.start).toBe(layout.start);
    expect(layout.regions.at(-1)!.end).toBe(layout.end);
    expect(layout.regions.slice(0, -1).map((span) => span.end)).toEqual(
      layout.regions.slice(1).map((span) => span.start),
    );
    for (const span of layout.regions) {
      expect(layout.stops[span.firstStop]!.region.id).toBe(span.region.id);
      expect(layout.stops[span.lastStop]!.foe.boss).toBe(true);
    }
  });
});
