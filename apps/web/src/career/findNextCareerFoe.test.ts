import { careerRegions } from "@aegis/shared/career/careerRegions";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { expect, it } from "vitest";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";

function findNextId(victories: readonly string[]) {
  return findNextCareerFoe({ victories })?.foe.id;
}

it("points at the boss as soon as it opens, then at the next region", () => {
  expect(findNextCareerFoe({ victories: [] })).toMatchObject({ foe: { id: "agumon" }, number: 1 });
  expect(findNextId(["agumon"])).toBe("palmon");
  expect(findNextCareerFoe({ victories: ["agumon", "palmon"] })).toMatchObject({ foe: { id: "greymon" }, number: 4 });
  expect(findNextId(["agumon", "palmon", "greymon"])).toBe("drimogemon");
});

it("leaves the optional region and then the skipped rivals for the end", () => {
  const skipped = "kunemon";
  const gearSavanna = careerRegions.find(({ optional }) => optional)!.foes.map(({ id }) => id);
  const main = careerRivalIds.filter((id) => id !== skipped && !gearSavanna.includes(id));
  expect(findNextId(main)).toBe("patamon");
  expect(findNextId([...main, ...gearSavanna])).toBe(skipped);
  expect(findNextId(careerRivalIds)).toBeUndefined();
});
