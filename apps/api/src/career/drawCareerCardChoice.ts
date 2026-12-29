import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { PackRarity } from "@aegis/shared/packOpening/PackRarity";

type Params = { productIds: readonly string[]; random: () => number };

export function drawCareerCardChoice({ productIds, random }: Params): string[] {
  const pool = new Set(
    productIds.flatMap(
      (productId) =>
        findBoosterProduct(productId)
          ?.printings.filter((printing) => printing.rarity === PackRarity.SUPER_RARE.value)
          .map((printing) => printing.cardId) ?? [],
    ),
  );
  const cardIds = [...pool];
  const chosen: string[] = [];
  while (chosen.length < careerEconomy.bossChoices && cardIds.length > 0) {
    chosen.push(...cardIds.splice(Math.floor(random() * cardIds.length), 1));
  }
  return chosen;
}
