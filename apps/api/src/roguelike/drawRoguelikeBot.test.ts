import { careerAreas } from "@aegis/shared/career/careerAreas";
import { expect, it } from "vitest";
import { drawRoguelikeBot } from "#api/roguelike/drawRoguelikeBot";

const [first, second] = careerAreas;

it("gives a new player the first rival of the Journey", () => {
  const { foes, botDifficulty } = first!;
  expect(drawRoguelikeBot({ victories: [], random: () => 0.99 })).toEqual({ foeId: foes[0]!.id, botDifficulty });
});

it("gives a beaten rival of the last area the player reached", () => {
  const { foes, botDifficulty } = second!;
  const beaten = foes.slice(0, 2).map(({ id }) => id);
  const victories = [...beaten, ...first!.foes.map(({ id }) => id)];
  const draws = [0, 0.5, 0.99].map((value) => drawRoguelikeBot({ victories, random: () => value }));
  expect(new Set(draws.map(({ foeId }) => foeId))).toEqual(new Set(beaten));
  expect(draws.every((bot) => bot.botDifficulty === botDifficulty)).toBe(true);
});
