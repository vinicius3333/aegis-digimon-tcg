import { describe, expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { careerBackDimension } from "#shared/career/careerBackDimension";
import { careerRegions } from "#shared/career/careerRegions";
import { getCareerJourneyProgress } from "#shared/career/getCareerJourneyProgress";

const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));

describe("completing the Journey and unlocking Career Ranked", () => {
  it("counts each rival once and ignores unknown victories", () => {
    const repeated = [victories[0]!, victories[0]!, "unknown"];
    expect(getCareerJourneyProgress({ victories: repeated })).toEqual({ won: 1, total: 42, isComplete: false });
  });

  it("requires every rival even after beating the last boss", () => {
    const journey = careerRegions.flatMap(({ foes }) => foes.map(({ id }) => id));
    expect(getCareerJourneyProgress({ victories: journey })).toEqual({ won: 34, total: 42, isComplete: false });
    const missing = careerBackDimension[0]!.foes[0]!.id;
    expect(getCareerJourneyProgress({ victories: victories.filter((id) => id !== missing) })).toEqual({
      won: 41,
      total: 42,
      isComplete: false,
    });
  });

  it("opens after all 42 rivals without bonus objectives", () => {
    expect(getCareerJourneyProgress({ victories })).toEqual({ won: 42, total: 42, isComplete: true });
  });
});
