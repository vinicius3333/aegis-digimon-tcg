import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { CareerPackSort } from "@/career/boosters/CareerPackSort";
import type { CareerPull } from "@/career/boosters/CareerPull";
import { getCareerPullRank } from "@/career/boosters/getCareerPullRank";
import { COLOR_KEYS } from "@/design/theme";

type SortedCard = PackCard & Partial<Pick<CareerPull, "isNew" | "isAlternate">>;

type Params<Card> = {
  cards: readonly Card[];
  order: CareerPackSort;
  locale: string;
  getCardName: (id: string) => string;
};

export function sortCareerPackCards<Card extends SortedCard>({
  cards,
  order,
  locale,
  getCardName,
}: Params<Card>): readonly Card[] {
  if (order === CareerPackSort.ORIGINAL.value) {
    return cards;
  }
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  function compare(a: Card, b: Card) {
    switch (order) {
      case CareerPackSort.NAME.value:
        return collator.compare(getCardName(a.cardId), getCardName(b.cardId));
      case CareerPackSort.COLOR.value:
        return (
          COLOR_KEYS.findIndex((color) => color === a.colors[0]) -
          COLOR_KEYS.findIndex((color) => color === b.colors[0])
        );
      case CareerPackSort.RARITY.value:
        return getCareerPullRank(b) - getCareerPullRank(a) || Number(b.isNew ?? false) - Number(a.isNew ?? false);
      case CareerPackSort.LEVEL.value:
        return (a.level ?? Infinity) - (b.level ?? Infinity);
      case CareerPackSort.COST.value:
        return (a.playCost < 0 ? Infinity : a.playCost) - (b.playCost < 0 ? Infinity : b.playCost);
      default:
        return 0;
    }
  }
  return [...cards].sort((a, b) => compare(a, b) || collator.compare(a.cardId, b.cardId));
}
