import { describe, expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { getCareerPrize } from "#shared/career/getCareerPrize";

const foes = careerAreas.flatMap((region) => region.foes);
const bosses = foes.filter((foe) => foe.boss);
const rival = foes.find((foe) => !foe.boss)!;

describe("Journey victory rewards", () => {
  it("keeps the first boss prize and grants its permanent boost on later victories", () => {
    const foe = bosses[0]!;
    expect(getCareerPrize({ foe, victories: [] })).toEqual({ bits: 500, data: 0, packs: 3, hasCardChoice: true });
    const victories = [rival.id, foe.id, foe.id];
    expect(getCareerPrize({ foe, victories })).toEqual({ bits: 250, data: 100, packs: 0, hasCardChoice: false });
    expect(getCareerPrize({ foe: bosses[1]!, victories })).toEqual({
      bits: 550,
      data: 100,
      packs: 3,
      hasCardChoice: true,
    });
  });

  it("still pays the boss bonuses when a save has all bosses but is missing a rival", () => {
    const victories = foes.filter(({ id }) => id !== rival.id).map(({ id }) => id);
    victories.push(bosses[0]!.id, "unknown");
    expect(getCareerPrize({ foe: bosses[0]!, victories })).toEqual({
      bits: 1000,
      data: 1600,
      packs: 0,
      hasCardChoice: false,
    });
  });

  it("keeps the final boss prize until the Journey has been completed", () => {
    const victories = foes.slice(0, -1).map(({ id }) => id);
    expect(getCareerPrize({ foe: foes.at(-1)!, victories })).toEqual({
      bits: 1250,
      data: 1500,
      packs: 3,
      hasCardChoice: true,
    });
  });

  it("pays the same full Journey prize on every rematch in a completed save", () => {
    const victories = foes.map(({ id }) => id);
    for (const foe of foes) {
      expect(getCareerPrize({ foe, victories })).toEqual({
        bits: 2500,
        data: 12000,
        packs: 0,
        hasCardChoice: false,
      });
    }
  });
});
