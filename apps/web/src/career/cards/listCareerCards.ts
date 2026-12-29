import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CardDefinition } from "@aegis/shared/cards/types";
import { sortByCollection } from "@/screens/cardSorting";

type Params = { owned: CareerCounts; victories: readonly string[]; starters: readonly CareerShopStarter[] };

export function listCareerCards({ owned, victories, starters }: Params): CardDefinition[] {
  const cardIds = new Set([...getCareerCraftableCards({ victories, starters }), ...Object.keys(owned)]);
  const cards = [...cardIds].map((cardId) => getCardDefinition(cardId)).filter((card) => card !== undefined);
  return sortByCollection(cards);
}
