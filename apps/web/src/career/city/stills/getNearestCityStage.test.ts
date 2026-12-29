import { careerRegions } from "@aegis/shared/career/careerRegions";
import { describe, expect, it } from "vitest";
import { cityStages } from "@/career/city/stills/cityStages";
import { getNearestCityStage } from "@/career/city/stills/getNearestCityStage";

describe("getNearestCityStage", () => {
  it.each([
    [0, "stage-new"],
    [7, "stage-new"],
    [8, "stage-middle"],
    [24, "stage-middle"],
    [25, "stage-complete"],
    [34, "stage-complete"],
  ])("shows the city closest to %i wins", (victoryCount, name) => {
    expect(getNearestCityStage({ victoryCount })).toBe(name);
  });

  it("ends with the city that holds every rival", () => {
    expect(cityStages.at(-1)?.victories).toBe(careerRegions.flatMap(({ foes }) => foes).length);
  });
});
