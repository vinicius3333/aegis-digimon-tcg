import { releaseDateForSet } from "@aegis/shared/cards/cardPool";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { getCareerNewestSet } from "@aegis/shared/career/getCareerNewestSet";

type Params = { cardIds: readonly string[] };

export function getCareerNewestRegularSet({ cardIds }: Params) {
  return getCareerNewestSet({
    cardIds: cardIds.filter((cardId) => releaseDateForSet(getCardDefinition(cardId)?.set ?? "") !== undefined),
  });
}
