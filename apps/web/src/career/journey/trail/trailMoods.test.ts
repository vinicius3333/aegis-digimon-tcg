import { careerRegions } from "@aegis/shared/career/careerRegions";
import { describe, expect, it } from "vitest";
import { trailMoods } from "@/career/journey/trail/trailMoods";

describe("trailMoods", () => {
  it.each(Object.entries(trailMoods))("gives every region its own %s sky", (_, moods) => {
    const horizons = careerRegions.map((region) => moods[region.id]?.skyHorizon);
    expect(horizons).not.toContain(undefined);
    expect(new Set(horizons).size).toBe(careerRegions.length);
  });
});
