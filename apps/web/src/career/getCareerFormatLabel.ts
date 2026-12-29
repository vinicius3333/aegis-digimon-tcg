import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { Translate } from "@/i18n/translationTypes";

type Params = { format: DeckFormat; t: Translate };

export function getCareerFormatLabel({ format, t }: Params): string {
  return format === "standard" ? t("career.league.allSets") : t("career.league.upTo", { set: format });
}
