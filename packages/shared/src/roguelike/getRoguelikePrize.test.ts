import { expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { getCareerPrize } from "#shared/career/getCareerPrize";
import { getRoguelikePrize } from "#shared/roguelike/getRoguelikePrize";
import { roguelikePrizes } from "#shared/roguelike/roguelikePrizes";

const foes = careerAreas.flatMap((area) => area.foes);
const everyone = foes.map(({ id }) => id);
const wins = roguelikePrizes.byWins.map((_, index) => index);

it("pays a run without wins and pays more for every win", () => {
  const prizes = wins.map((won) => getRoguelikePrize({ run: { wins: won, fullGames: 3 }, victories: [] }));
  expect(prizes[0]!.bits).toBeGreaterThan(0);
  expect(prizes[0]!.packs).toBe(1);
  for (const [index, prize] of prizes.slice(1).entries()) {
    expect(prize.bits).toBeGreaterThan(prizes[index]!.bits);
    expect(prize.packs).toBeGreaterThanOrEqual(prizes[index]!.packs);
  }
});

it("pays a run without wins by its full games, and the booster only after three", () => {
  const prizes = [0, 1, 2, 3].map((fullGames) =>
    getRoguelikePrize({ run: { wins: 0, fullGames }, victories: everyone }),
  );
  const whole = prizes[3]!;
  expect(prizes).toEqual([
    { bits: 0, data: 0, packs: 0 },
    { bits: Math.floor(whole.bits / 3), data: Math.floor(whole.data / 3), packs: 0 },
    { bits: Math.floor((whole.bits * 2) / 3), data: Math.floor((whole.data * 2) / 3), packs: 0 },
    { bits: 750, data: 1500, packs: 1 },
  ]);
});

it.each([
  { wins: 0, bits: 750, data: 1500, packs: 1 },
  { wins: 1, bits: 1500, data: 3000, packs: 1 },
  { wins: 2, bits: 3000, data: 6000, packs: 2 },
  { wins: 3, bits: 4500, data: 9000, packs: 3 },
  { wins: 4, bits: 6000, data: 12000, packs: 4 },
  { wins: 5, bits: 9000, data: 18000, packs: 6 },
])("pays $bits Bits and $data Data for $wins wins after the whole Journey", ({ wins: won, ...prize }) => {
  expect(getRoguelikePrize({ run: { wins: won, fullGames: 3 }, victories: everyone })).toEqual(prize);
});

it("pays the whole prize of a run with a win, however few matches it had", () => {
  const [short, long] = [1, 4].map((fullGames) =>
    getRoguelikePrize({ run: { wins: 1, fullGames }, victories: everyone }),
  );
  expect(short).toEqual(long);
});

it("pays at least one repeat win against the best beaten bot for every match won", () => {
  for (const victories of [everyone.slice(0, 1), everyone.slice(0, 20), everyone]) {
    const best = foes
      .filter(({ id }) => victories.includes(id))
      .map((foe) => getCareerPrize({ foe, victories }))
      .reduce((top, prize) => (prize.bits > top.bits ? prize : top));
    for (const won of wins.slice(1)) {
      const prize = getRoguelikePrize({ run: { wins: won, fullGames: won }, victories });
      expect(prize.bits).toBeGreaterThanOrEqual(won * best.bits);
      expect(prize.data).toBeGreaterThanOrEqual(won * best.data);
    }
  }
});

it("always pays whole Bits and Data", () => {
  for (let beaten = 0; beaten <= everyone.length; beaten++) {
    for (const won of wins) {
      const prize = getRoguelikePrize({ run: { wins: won, fullGames: 1 }, victories: everyone.slice(0, beaten) });
      expect([prize.bits, prize.data].every(Number.isInteger)).toBe(true);
    }
  }
});
