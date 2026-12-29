import type { TranslationKey } from "@/i18n/translationTypes";
import { BoosterOddsKind } from "@/packOpening/boosterTab/BoosterOddsKind";

export function getPackRarityKey(rarity: string | undefined): TranslationKey | undefined {
  return Object.values(BoosterOddsKind).find((kind) => kind.value === rarity)?.labelKey;
}
