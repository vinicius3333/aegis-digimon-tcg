import type { DeckFormat } from "@aegis/shared/deckFormat";
import { careerOpenFormat } from "@/career/careerOpenFormat";
import type { Translate } from "@/i18n/translationTypes";

type Params = { format: DeckFormat; t: Translate };

export function getCareerFormatLabel({ format, t }: Params): string {
  return format === careerOpenFormat ? t("career.format.allSets") : t("career.format.upTo", { set: format });
}
