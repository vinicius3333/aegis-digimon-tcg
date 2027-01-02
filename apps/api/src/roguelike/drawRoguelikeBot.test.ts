import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { expect, it } from "vitest";
import { drawRoguelikeBot } from "#api/roguelike/drawRoguelikeBot";

const [first, second, third, fourth] = careerAreas;
const steps = Array.from({ length: 24 }, (_, step) => step / 24);

function listFoeIds(areas: readonly CareerRegion[]): string[] {
  return areas.flatMap(({ foes }) => foes.map(({ id }) => id));
}

function drawEveryBot(victories: readonly string[]) {
  return steps.flatMap((areaDraw) =>
    steps.map((foeDraw) => {
      const draws = [areaDraw, foeDraw];
      return drawRoguelikeBot({ victories, random: () => draws.shift()! });
    }),
  );
}

it("gives a new player the first rival of the Journey", () => {
  const { foes, botDifficulty } = first!;
  expect(drawRoguelikeBot({ victories: [], random: () => 0.99 })).toEqual({ foeId: foes[0]!.id, botDifficulty });
});

it("gives only beaten rivals of the last three areas the player reached", () => {
  const beaten = fourth!.foes.slice(0, 2).map(({ id }) => id);
  const bots = drawEveryBot([...beaten, ...listFoeIds([first!, second!, third!])]);
  expect(new Set(bots.map(({ foeId }) => foeId))).toEqual(new Set([...listFoeIds([second!, third!]), ...beaten]));
});

it("gives every area the same chance, even an area with one rival", () => {
  const lonely = careerAreas.findIndex(({ foes }) => foes.length === 1);
  const { foes, botDifficulty } = careerAreas[lonely]!;
  const bots = drawEveryBot(listFoeIds(careerAreas.slice(0, lonely + 1)));
  const drawn = bots.filter(({ foeId }) => foeId === foes[0]!.id);
  expect(drawn).toHaveLength(bots.length / 3);
  expect(drawn.every((bot) => bot.botDifficulty === botDifficulty)).toBe(true);
});
