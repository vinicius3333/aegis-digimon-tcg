import type { CareerCounts, CareerDeck } from "@aegis/shared/career/CareerContracts";
import { countOwnedCareerCards } from "@/career/decks/countOwnedCareerCards";
import { getCareerDeckCards } from "@/career/getCareerDeckCards";

type Params = { deck: Pick<CareerDeck, "mainDeck" | "eggDeck">; owned: CareerCounts };

export function getCareerDeckOwnership({ deck, owned }: Params) {
  const cardIds = getCareerDeckCards(deck);
  const ownedCount = countOwnedCareerCards({ cardIds, owned });
  return { ownedCount, ownedLabel: `${ownedCount}/${cardIds.length}` };
}
