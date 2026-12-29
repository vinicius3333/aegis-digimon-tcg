import type { CareerDeck } from "@aegis/shared/career/CareerContracts";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { dominantColor, type DeckListing } from "@/game/decks";

type Params = { deck: Omit<CareerDeck, "updatedAt">; format: DeckFormat };

export function createCareerDeckListing({ deck, format }: Params): DeckListing {
  const { id, name, mainDeck, eggDeck } = deck;
  return {
    id,
    name,
    mainDeck,
    eggDeck,
    format,
    coverCardId: getCareerAceCardId({ cardIds: mainDeck }),
    blurb: "",
    color: dominantColor(mainDeck),
  };
}
