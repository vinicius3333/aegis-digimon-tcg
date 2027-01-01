import type { TranslationKey } from "@/i18n/translationTypes";

const sharedLines: readonly TranslationKey[] = [
  "career.resident.thanks",
  "career.resident.luck",
  "career.resident.lively",
  "career.resident.rematch",
  "career.resident.next",
];

type Params = { residentId: string; taps: number; greets: number };

export function getResidentLineKey({ residentId, taps, greets }: Params): TranslationKey {
  return taps % 2 === 0
    ? (`career.resident.${residentId}` as TranslationKey)
    : sharedLines[greets % sharedLines.length]!;
}
