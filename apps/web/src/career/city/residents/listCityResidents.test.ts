import { careerAreas } from "@aegis/shared/career/careerAreas";
import { describe, expect, it } from "vitest";
import { listCityResidents } from "@/career/city/residents/listCityResidents";

const readIds = (params: Parameters<typeof listCityResidents>[0]) => listCityResidents(params).map(({ id }) => id);

describe("listCityResidents", () => {
  it("keeps the city empty until the first win", () => {
    expect(readIds({ victories: [], limit: 5, turn: 3 })).toEqual([]);
  });

  it("puts the Digimon that just moved in first", () => {
    expect(readIds({ victories: ["agumon", "palmon", "kunemon"], limit: 5, turn: 0 })).toEqual([
      "kunemon",
      "palmon",
      "agumon",
    ]);
  });

  it("keeps the newest resident and changes the others on every turn", () => {
    const victories = ["agumon", "palmon", "kunemon", "greymon", "drimogemon"];
    expect(readIds({ victories, limit: 3, turn: 0 })).toEqual(["drimogemon", "greymon", "kunemon"]);
    expect(readIds({ victories, limit: 3, turn: 1 })).toEqual(["drimogemon", "palmon", "agumon"]);
  });

  it("skips rivals whose picture is still in a frame", () => {
    expect(readIds({ victories: ["agumon", "drimogemon", "meramon"], limit: 4, turn: 0 })).toEqual([
      "drimogemon",
      "agumon",
    ]);
  });

  it("leaves the bosses of the Back Dimension out of the city", () => {
    const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
    const everyone = readIds({ victories, limit: 99, turn: 7 });
    expect(everyone).toHaveLength(19);
    expect(new Set(everyone).size).toBe(19);
    expect(everyone).not.toContain("omnimon");
  });
});
