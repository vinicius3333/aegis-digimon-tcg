import type { CardDefinition } from "@aegis/shared/cards/types";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { sortByCollection } from "@/screens/cardSorting";

type Params = {
  owned: CareerCounts;
  victories: readonly string[];
  starters: readonly CareerShopStarter[];
  data: number;
};

export type CareerCreation = { card: CardDefinition; cost: number };

export function listCareerCreations({ owned, victories, starters, data }: Params): CareerCreation[] {
  const missing = [...getCareerCraftableCards({ victories, starters })]
    .map((cardId) => getCardDefinition(cardId))
    .filter((card) => card !== undefined)
    .filter((card) => (owned[card.cardId] ?? 0) < card.maxCountInDeck);
  const creations = sortByCollection(missing).map((card) => ({
    card,
    cost: getCareerCraftCost({ cardId: card.cardId }) ?? 0,
  }));
  return creations.sort(
    (first, second) =>
      Number((owned[first.card.cardId] ?? 0) > 0) - Number((owned[second.card.cardId] ?? 0) > 0) ||
      Number(first.cost > data) - Number(second.cost > data) ||
      second.cost - first.cost,
  );
}
