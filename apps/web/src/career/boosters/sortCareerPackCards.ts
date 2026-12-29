import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { careerCardRarities } from "@/career/boosters/careerCardRarities";
import { CareerPackSort } from "@/career/boosters/CareerPackSort";
import { COLOR_KEYS } from "@/design/theme";

type Params = {
  cards: readonly PackCard[];
  order: CareerPackSort;
  locale: string;
  getCardName: (id: string) => string;
};

export function sortCareerPackCards({ cards, order, locale, getCardName }: Params): readonly PackCard[] {
  if (order === CareerPackSort.ORIGINAL.value) {
    return cards;
  }
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  function compare(a: PackCard, b: PackCard) {
    switch (order) {
      case CareerPackSort.NAME.value:
        return collator.compare(getCardName(a.cardId), getCardName(b.cardId));
      case CareerPackSort.COLOR.value:
        return (
          COLOR_KEYS.findIndex((color) => color === a.colors[0]) -
          COLOR_KEYS.findIndex((color) => color === b.colors[0])
        );
      case CareerPackSort.RARITY.value:
        return (
          careerCardRarities.findIndex((rarity) => rarity === b.rarity) -
          careerCardRarities.findIndex((rarity) => rarity === a.rarity)
        );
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
