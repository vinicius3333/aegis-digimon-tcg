import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";

type Params = { cardId: string; profile: CareerProfile };

export function getCareerCreationCost({ cardId, profile }: Params): number | undefined {
  const { starters, collection } = profile;
  const isFull = (collection.cards[cardId] ?? 0) >= (getCardDefinition(cardId)?.maxCountInDeck ?? 0);
  return isFull || !getCareerCraftableCards({ victories: listCareerUnlocks(profile), starters }).has(cardId)
    ? undefined
    : getCareerCraftCost({ cardId });
}
