import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { expect, it } from "vitest";
import { getCareerProgress } from "@/career/getCareerProgress";

const journey = careerRegions.flatMap((region) => region.foes.map(({ id }) => id));
const bosses = careerBackDimension.flatMap((region) => region.foes.map(({ id }) => id));

it("counts the Journey on its own, even when a boss of the Back Dimension fell first", () => {
  expect(getCareerProgress({ victories: [...journey.slice(1), bosses[0]!] })).toEqual({
    won: journey.length - 1,
    total: journey.length,
  });
});

it("counts the bosses of the Back Dimension after the Journey", () => {
  expect(getCareerProgress({ victories: [...journey, bosses[0]!] })).toEqual({
    won: 1,
    total: bosses.length,
    areaName: "Back Dimension",
  });
});
