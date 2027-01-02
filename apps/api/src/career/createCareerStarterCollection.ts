import type { CareerCollection, CareerDeck } from "@aegis/shared/career/CareerContracts";
import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import { countCareerCards } from "#api/career/countCareerCards";
import { expandCareerCards } from "#api/career/expandCareerCards";

type Params = { starter: CareerShopStarterEntry; deckId: string; now: number };

export function createCareerStarterCollection({ starter, deckId, now }: Params): CareerCollection {
  const deck: CareerDeck = {
    id: deckId,
    name: "digimon" in starter ? `${starter.digimon}, ${starter.deckName}` : starter.deckName,
    mainDeck: expandCareerCards(starter.main),
    eggDeck: expandCareerCards(starter.eggs),
    updatedAt: now,
  };
  return { cards: countCareerCards([...deck.mainDeck, ...deck.eggDeck]), packs: {}, decks: [deck] };
}
