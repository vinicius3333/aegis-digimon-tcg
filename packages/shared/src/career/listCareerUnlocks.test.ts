import { describe, expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { careerRegions } from "#shared/career/careerRegions";
import { careerRivalIds } from "#shared/career/careerRivalIds";
import { CareerService } from "#shared/career/CareerService";
import { countArenaWinsToRegion } from "#shared/career/countArenaWinsToRegion";
import { getCareerOpenProducts } from "#shared/career/getCareerOpenProducts";
import { isCareerServiceOpen } from "#shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "#shared/career/listCareerUnlocks";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";

const asOf = "2026-12-31";
const { winsPerRegion } = roguelikeRules;
const [forest, tunnel, canyon] = careerRegions;
const firstSets = getCareerOpenProducts({ victories: [], asOf });

type OpenParams = { victories?: readonly string[]; arenaWins: number };

function listOpenSets({ victories = [], arenaWins }: OpenParams): string[] {
  return getCareerOpenProducts({ victories: listCareerUnlocks({ victories, arenaWins }), asOf }).filter(
    (productId) => !firstSets.includes(productId),
  );
}

function getBossId(region = forest!): string {
  return region.foes.find(({ boss }) => boss)!.id;
}

describe("Arena unlocks", () => {
  it("opens the next region every two wins", () => {
    expect(listOpenSets({ arenaWins: winsPerRegion - 1 })).toEqual([]);
    expect(listOpenSets({ arenaWins: winsPerRegion })).toEqual(forest!.opens);
    expect(listOpenSets({ arenaWins: winsPerRegion * 2 })).toEqual([...forest!.opens, ...tunnel!.opens]);
  });

  it("opens the same sets whether the boss or the Arena came first", () => {
    const expected = [...forest!.opens, ...tunnel!.opens];
    expect(listOpenSets({ victories: [getBossId()], arenaWins: winsPerRegion })).toEqual(expected);
  });

  it("never closes a set when a boss falls after the Arena opened the region", () => {
    for (let step = 0; step <= careerAreas.length; step++) {
      const arenaWins = step * winsPerRegion;
      const victories: string[] = [];
      let open = listOpenSets({ victories, arenaWins });
      for (const foeId of careerRivalIds) {
        victories.push(foeId);
        const next = listOpenSets({ victories, arenaWins });
        expect(next).toEqual(expect.arrayContaining(open));
        open = next;
      }
    }
  });

  it("opens the services of the region", () => {
    const victories = listCareerUnlocks({ victories: [], arenaWins: winsPerRegion });
    expect(isCareerServiceOpen({ service: CareerService.MISSIONS.value, victories })).toBe(true);
    expect(isCareerServiceOpen({ service: CareerService.LAB.value, victories })).toBe(false);
  });

  it("opens every released set without a Journey fight", () => {
    const arenaWins = careerAreas.length * winsPerRegion;
    expect(listOpenSets({ arenaWins })).toEqual(listOpenSets({ victories: careerRivalIds, arenaWins: 0 }));
    expect(listOpenSets({ arenaWins })).toContain("EX13");
  });

  it("counts the wins that are left for a region", () => {
    expect(countArenaWinsToRegion({ region: tunnel!, victories: [], arenaWins: 1 })).toBe(winsPerRegion * 2 - 1);
    expect(countArenaWinsToRegion({ region: canyon!, victories: [getBossId()], arenaWins: 0 })).toBe(winsPerRegion * 2);
  });
});
