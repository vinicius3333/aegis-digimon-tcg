import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

const sentenceEnd = /\.(?=.)(?!(?:for|if) [^.]*\bmaximum\b)/g;
const dependentStart = /^(?:when|whenever|while|for(?! (?:each|every)\b)|during|until)\b/;

export function splitSentences(clause: ClauseTemplate): ClauseTemplate[] | undefined {
  const { template } = clause;
  const ends = [...hideQuotedText(template).matchAll(sentenceEnd)].map(({ index }) => index);
  if (ends.length === 0 || ends.length >= suggestionLimits.chainPartsMax || template.includes("・")) {
    return undefined;
  }
  const parts = [...ends, template.length].map((end, position) =>
    sliceClauseTemplate({ clause, start: position === 0 ? 0 : (ends[position - 1] ?? 0) + 1, end }),
  );
  const isUnclear = parts.some(({ template: part }, position) => {
    const next = parts[position + 1]?.template;
    return next !== undefined && (dependentStart.test(part) || (part.startsWith("if ") && !next.startsWith("if ")));
  });
  return isUnclear ? undefined : parts;
}
