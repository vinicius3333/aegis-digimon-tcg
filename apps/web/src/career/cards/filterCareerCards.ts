import type { CardDefinition } from "@aegis/shared/cards/types";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { matchesCareerCardQuery } from "@/career/cards/matchesCareerCardQuery";

type Params = {
  cards: readonly CardDefinition[];
  owned: CareerCounts;
  filters: CareerCardFilters;
  newCardIds?: ReadonlySet<string>;
  getCardName: (cardId: string) => string;
};

export function filterCareerCards({ cards, owned, filters, getCardName, newCardIds }: Params): CardDefinition[] {
  const { set, color, show, query } = filters;
  return cards.filter((card) => {
    const isOwned = (owned[card.cardId] ?? 0) > 0;
    return (
      (set === "" || card.set === set) &&
      (!filters.rarity || card.rarity === filters.rarity) &&
      (!filters.onlyNew || newCardIds?.has(card.cardId)) &&
      (color === "" || card.colors.some((entry) => entry === color)) &&
      (show === CareerCardFilter.ALL.value || isOwned === (show === CareerCardFilter.OWNED.value)) &&
      matchesCareerCardQuery({ card, query, getCardName })
    );
  });
}
