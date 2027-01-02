import { releaseDateForCard } from "#shared/cards/cardPool";
import { getCardDefinition } from "#shared/cards/registry";

type Params = { cardIds: readonly string[] };

type Result = { set: string; releaseDate: string };

export function getCareerNewestSet({ cardIds }: Params): Result | undefined {
  let newest: Result | undefined;
  for (const cardId of new Set(cardIds)) {
    const card = getCardDefinition(cardId);
    const releaseDate = card ? releaseDateForCard(card) : undefined;
    if (card && releaseDate && (!newest || releaseDate > newest.releaseDate)) {
      newest = { set: card.set, releaseDate };
    }
  }
  return newest;
}
