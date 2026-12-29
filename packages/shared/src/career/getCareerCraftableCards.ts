import { getCareerReleaseCutoff } from "#shared/career/getCareerReleaseCutoff";
import { CareerCardCost } from "#shared/career/CareerCardCost";
import { CareerShopStarter } from "#shared/career/CareerShopStarter";
import { getCareerCraftCost } from "#shared/career/getCareerCraftCost";
import { getCareerReleasedProducts } from "#shared/career/getCareerReleasedProducts";
import { releaseDateForCard } from "#shared/cards/cardPool";
import { getLimitedCardAvailability } from "#shared/cards/getLimitedCardAvailability";
import { allCards } from "#shared/cards/registry";

type Params = { victories: readonly string[]; asOf?: string; starters: readonly CareerShopStarter[] };

export function getCareerCraftableCards({ victories, asOf, starters }: Params): Set<string> {
  const products = getCareerReleasedProducts({ victories, asOf });
  const unprintedSets = new Set(products.filter(({ printings }) => printings.length === 0).map(({ value }) => value));
  const printed = products.flatMap((product) => product.printings.map((printing) => printing.cardId));
  const cutoff = getCareerReleaseCutoff(products);
  const acquired = Object.values(CareerShopStarter).filter((starter) => starters.includes(starter.value));
  const starterSets = new Set<string>(acquired.map((starter) => starter.productId));
  const bonusCards = allCards()
    .filter((card) => {
      if (card.isToken || card.maxCountInDeck <= 0) {
        return false;
      }
      if (starterSets.has(card.set)) {
        return true;
      }
      if (!unprintedSets.has(card.set) && card.set !== "P" && card.rarity !== CareerCardCost.PROMO.value) {
        return false;
      }
      const date = getLimitedCardAvailability(card.cardId)?.legalDate ?? releaseDateForCard(card);
      return cutoff && date && date <= cutoff;
    })
    .map((card) => card.cardId);
  const starterCards = acquired.flatMap((starter) => [...starter.main, ...starter.eggs].map(([cardId]) => cardId));
  return new Set(
    [...printed, ...starterCards, ...bonusCards].filter((cardId) => getCareerCraftCost({ cardId }) !== undefined),
  );
}
