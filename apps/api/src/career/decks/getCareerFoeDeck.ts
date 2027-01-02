import { famousDeckById } from "@aegis/shared/decks/index";
import type { DeckCards } from "@aegis/shared/decks/legality";
import { careerFoeCatalogDecks } from "#api/career/decks/careerFoeCatalogDecks";
import { careerFoeDecks } from "#api/career/decks/careerFoeDecks";
import { expandCareerCards } from "#api/career/expandCareerCards";

type Params = { foeId: string };

type Result = DeckCards & { mainDeck: string[]; eggDeck: string[] };

export function getCareerFoeDeck({ foeId }: Params): Result {
  const deck = careerFoeDecks[foeId];
  if (deck) {
    return { mainDeck: expandCareerCards(deck.main), eggDeck: expandCareerCards(deck.eggs) };
  }
  const catalogDeck = famousDeckById(careerFoeCatalogDecks[foeId] ?? "");
  if (!catalogDeck) {
    throw new Error(`Missing career deck: ${foeId}`);
  }
  return { mainDeck: [...catalogDeck.decklist.mainDeck], eggDeck: [...catalogDeck.decklist.eggDeck] };
}
