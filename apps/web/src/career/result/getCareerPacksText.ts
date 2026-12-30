import type { Translate } from "@/i18n/translationTypes";

type Params = { count: number; t: Translate };

export function getCareerPacksText({ count, t }: Params): string {
  return count === 1 ? t("career.loot.packsOne") : t("career.loot.packsMany", { count });
}
