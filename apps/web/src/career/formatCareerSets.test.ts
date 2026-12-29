import { careerRegions } from "@aegis/shared/career/careerRegions";
import { expect, it } from "vitest";
import { formatCareerSets } from "@/career/formatCareerSets";

const region = { ...careerRegions[0]!, opens: ["BT6", "EX1", "EX13"] };

it("announces a set only from its release day", () => {
  expect(formatCareerSets({ region, locale: "en", asOf: "2026-10-01" })).toBe("BT6 and EX1");
  expect(formatCareerSets({ region, locale: "en", asOf: "2026-10-02" })).toBe("BT6, EX1, and EX13");
});
