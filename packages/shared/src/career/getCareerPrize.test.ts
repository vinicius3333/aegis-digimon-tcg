import { describe, expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { getCareerPrize } from "#shared/career/getCareerPrize";

const foes = careerAreas.flatMap((region) => region.foes);
const bosses = foes.filter((foe) => foe.boss);
const rival = foes.find((foe) => !foe.boss)!;

describe("Journey victory rewards", () => {
  it("keeps the first boss prize and grants its permanent boost on later victories", () => {
    const foe = bosses[0]!;
    expect(getCareerPrize({ foe, victories: [] })).toEqual({ bits: 800, data: 0, packs: 4, hasBoosterChoice: true });
    const victories = [rival.id, foe.id, foe.id];
    expect(getCareerPrize({ foe, victories })).toEqual({ bits: 250, data: 100, packs: 0, hasBoosterChoice: false });
    expect(getCareerPrize({ foe: bosses[1]!, victories })).toEqual({
      bits: 850,
      data: 100,
      packs: 4,
      hasBoosterChoice: true,
    });
  });

  it("counts every beaten boss on a first win, also when the save missed an early rival", () => {
    const victories = foes.filter(({ id }) => id !== rival.id).map(({ id }) => id);
    victories.push(bosses[0]!.id, "unknown");
    const boosted = { bits: 1000, data: 1600, hasBoosterChoice: false };
    expect(getCareerPrize({ foe: rival, victories })).toEqual({ ...boosted, packs: 1 });
    expect(getCareerPrize({ foe: bosses.at(-1)!, victories })).toEqual({ ...boosted, packs: 0 });
  });

  it("keeps the final boss prize until the Journey has been completed", () => {
    const victories = foes.slice(0, -1).map(({ id }) => id);
    expect(getCareerPrize({ foe: foes.at(-1)!, victories })).toEqual({
      bits: 1550,
      data: 1500,
      packs: 4,
      hasBoosterChoice: true,
    });
  });

  it.each([
    { id: "agumon", bits: 250, data: 100 },
    { id: "machinedramon", bits: 900, data: 1560 },
    { id: "susanoomon", bits: 1500, data: 3000 },
  ])("pays $bits Bits and $data Data to beat $id again after the whole Journey", ({ id, bits, data }) => {
    const foe = foes.find((candidate) => candidate.id === id)!;
    const victories = foes.map((beaten) => beaten.id);
    expect(getCareerPrize({ foe, victories })).toEqual({ bits, data, packs: 0, hasBoosterChoice: false });
  });

  it("never pays a repeat win in a later region less than one in an earlier region", () => {
    for (let beaten = 1; beaten <= foes.length; beaten++) {
      const victories = foes.slice(0, beaten).map(({ id }) => id);
      for (const isBoss of [true, false]) {
        const prizes = foes
          .slice(0, beaten)
          .filter((foe) => Boolean(foe.boss) === isBoss)
          .map((foe) => getCareerPrize({ foe, victories }));
        for (const [index, prize] of prizes.slice(1).entries()) {
          expect(prize.bits).toBeGreaterThanOrEqual(prizes[index]!.bits);
          expect(prize.data).toBeGreaterThanOrEqual(prizes[index]!.data);
        }
      }
    }
  });

  it("pays the boss of a region more than its other rivals", () => {
    const victories = foes.map(({ id }) => id);
    for (const { foes: regionFoes } of careerAreas) {
      const boss = regionFoes.find((foe) => foe.boss);
      for (const foe of regionFoes.filter((candidate) => boss && !candidate.boss)) {
        expect(getCareerPrize({ foe: boss!, victories }).data).toBeGreaterThan(getCareerPrize({ foe, victories }).data);
      }
    }
  });

  it("never pays a repeat win less once the Journey is complete", () => {
    const victories = foes.map(({ id }) => id);
    for (const foe of foes.slice(0, -1)) {
      const before = getCareerPrize({ foe, victories: victories.slice(0, -1) });
      const after = getCareerPrize({ foe, victories });
      expect(after.bits).toBeGreaterThanOrEqual(before.bits);
      expect(after.data).toBeGreaterThanOrEqual(before.data);
    }
  });
});
