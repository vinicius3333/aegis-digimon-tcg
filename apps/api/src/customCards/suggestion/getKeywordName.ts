import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";

export function getKeywordName(text: string): string {
  return normalizeClauseText(text)
    .toLowerCase()
    .replace(/^</, "")
    .replace(/(?: up to )?[+-]?\d.*|\(.*|>.*/, "")
    .replace(/[^a-z]/g, "");
}
