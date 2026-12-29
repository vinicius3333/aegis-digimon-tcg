import { resolveCardArt } from "#shared/cards/arts";
import type { BoosterProduct } from "#shared/packOpening/BoosterProduct";
import { getBoosterProductPool } from "#shared/packOpening/getBoosterProductPool";

export function getCareerPackPool(product: BoosterProduct) {
  const printings = product.printings.map((printing) => {
    const { cardId, artId, rarity } = printing;
    if (artId && resolveCardArt(cardId, artId).artId !== artId) {
      return { cardId, rarity };
    }
    return printing;
  });
  return getBoosterProductPool({ ...product, printings });
}
