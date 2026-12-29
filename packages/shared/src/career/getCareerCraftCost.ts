import { CareerCardCost } from "#shared/career/CareerCardCost";
import { getCardDefinition } from "#shared/cards/registry";

type Params = { cardId: string };

export function getCareerCraftCost({ cardId }: Params): number | undefined {
  const rarity = getCardDefinition(cardId)?.rarity;
  return Object.values(CareerCardCost).find((cost) => cost.value === rarity)?.data;
}
