import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { expect, it } from "vitest";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";

it.each(Object.values(CareerStarter))("picks the ace of the $digimon starter", ({ main, aceCardId }) => {
  expect(getCareerAceCardId({ cardIds: main.map(([cardId]) => cardId) })).toBe(aceCardId);
});

it("has no ace for an empty deck", () => {
  expect(getCareerAceCardId({ cardIds: [] })).toBeUndefined();
});
