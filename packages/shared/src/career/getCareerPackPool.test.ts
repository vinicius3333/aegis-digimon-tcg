import { expect, it } from "vitest";
import { resolveCardArt } from "#shared/cards/arts";
import { getCareerPackPool } from "#shared/career/getCareerPackPool";
import { isCareerProductReady } from "#shared/career/isCareerProductReady";
import { boosterProducts } from "#shared/packOpening/boosterProducts";

it("keeps each available booster playable and only awards registered artwork", () => {
  for (const product of boosterProducts.filter(({ value }) => isCareerProductReady({ productId: value }))) {
    const pool = getCareerPackPool(product);
    expect(pool).toHaveLength(product.printings.length);
    expect(
      pool.every((card, index) => {
        const { cardId, artId, rarity } = product.printings[index]!;
        return (
          card.cardId === cardId &&
          card.rarity === rarity &&
          (card.artId ?? cardId) === resolveCardArt(cardId, artId).artId
        );
      }),
    ).toBe(true);
  }
});
