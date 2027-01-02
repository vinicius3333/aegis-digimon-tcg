import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import type { TranslationKey } from "@/i18n/translationTypes";
import { BoosterOddsKind } from "@/packOpening/boosterTab/BoosterOddsKind";
import { getPackRarityKey } from "@/packOpening/getPackRarityKey";

export function getCareerRarityKey(rarity: string | undefined): TranslationKey {
  return rarity === CareerCardCost.PROMO.value
    ? "career.card.promo"
    : (getPackRarityKey(rarity) ?? BoosterOddsKind.COMMON.labelKey);
}
