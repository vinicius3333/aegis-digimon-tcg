import { describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { canBorrowCareerDeck } from "@aegis/shared/career/canBorrowCareerDeck";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { deckLegality } from "@aegis/shared/decks/legality";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";

const smallestColorShare = 0.1;

function listDeckColors(cardIds: readonly string[]): string[] {
  const counts = new Map<string, number>();
  for (const color of cardIds.flatMap((cardId) => getCardDefinition(cardId)?.colors ?? [])) {
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count >= cardIds.length * smallestColorShare)
    .sort(([, left], [, right]) => right - left)
    .map(([color]) => color);
}

describe("career foe decks", () => {
  for (const region of careerAreas) {
    it.each(region.foes.map((foe) => foe.id))(`gives %s a legal deck for ${region.format}`, (foeId) => {
      const deck = getCareerFoeDeck({ foeId });
      expect(deckLegality(deck, { format: region.format })).toMatchObject({ legal: true });
    });
  }

  it.each(careerAreas.flatMap((region) => region.foes).map(({ id, colors }) => [id, colors] as const))(
    "names the colors %s really plays, from most to fewest cards",
    (foeId, colors) => {
      expect(listDeckColors(getCareerFoeDeck({ foeId }).mainDeck)).toEqual(colors);
    },
  );

  it("lends a deck in every later area whose format allows it, and nowhere else", () => {
    const mismatches = careerAreas.flatMap((lender, index) =>
      lender.foes.flatMap((foe) =>
        careerAreas
          .slice(index)
          .filter((region) => {
            const { legal } = deckLegality(getCareerFoeDeck({ foeId: foe.id }), { format: region.format });
            return legal !== canBorrowCareerDeck({ foe, region });
          })
          .map((region) => `${foe.id} in ${region.format}`),
      ),
    );
    expect(mismatches).toEqual([]);
  });
});
