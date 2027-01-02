import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { describe, expect, it } from "vitest";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";

describe("getCareerStageNumber", () => {
  it("numbers the rivals inside their region", () => {
    const region = careerRegions[7]!;
    expect(region.foes.map((foe) => getCareerStageNumber({ region, foe }))).toEqual(["8-1", "8-2", "8-3", "8-4"]);
  });

  it("numbers the post-game bosses as one area, also for a copy of the stage", () => {
    const codes = careerBackDimension.map((region) =>
      getCareerStageNumber({ region: { ...region }, foe: region.foes[0]! }),
    );
    expect(codes).toEqual(["9-1", "9-2", "9-3", "9-4", "9-5", "9-6", "9-7", "9-8"]);
  });
});
