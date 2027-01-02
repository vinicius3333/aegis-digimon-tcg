import type { RivalMoment } from "@/career/talk/RivalMoment";
import type { TranslationKey } from "@/i18n/translationTypes";

type Params = { foeId: string; moment: RivalMoment };

export function getRivalLineKey({ foeId, moment }: Params): TranslationKey {
  return `career.rival.${foeId}.${moment}` as TranslationKey;
}
