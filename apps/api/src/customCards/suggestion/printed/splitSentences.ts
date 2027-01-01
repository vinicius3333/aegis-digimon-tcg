import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

const sentenceEnd = /\.(?=.)(?!(?:for|if) [^.]*\bmaximum\b)/g;
const conditionStart = /^if\b/;
const heldStart = /^while\b/;
const dependentStart = /^(?:when|whenever|while|for(?! (?:each|every)\b)|during)\b/;
const ownWatch = /^when(?:ever)? (?![^,]*\b(?:it|that|this effect|those|them)\b)[^,]+,/;
const countedStart = /^for (?:each|every) [^.,]* (?:this way|(?:by|with) this effect),/;
const boundStart = /^(?:(?:it|they|that digimon) |at [^.,]{1,80},(?:delete the just played|return it) )/;

export function splitSentences(clause: ClauseTemplate): ClauseTemplate[] | undefined {
  const { template } = clause;
  const ends: number[] = [];
  for (const { index } of hideQuotedText(template).matchAll(sentenceEnd)) {
    const isBound = template.startsWith("if ", (ends.at(-1) ?? -1) + 1) && boundStart.test(template.slice(index + 1));
    if (!isBound) {
      ends.push(index);
    }
  }
  if (ends.length === 0 || ends.length >= suggestionLimits.chainPartsMax || template.includes("・")) {
    return undefined;
  }
  const parts = [...ends, template.length].map((end, position) =>
    sliceClauseTemplate({ clause, start: position === 0 ? 0 : (ends[position - 1] ?? 0) + 1, end }),
  );
  const isUnclear = parts.some(({ template: part }, position) => {
    const next = parts[position + 1]?.template;
    if (next === undefined) {
      return false;
    }
    const isRepeatedStart = [heldStart, ownWatch].some((start) => start.test(part) && start.test(next));
    const isIndependent = conditionStart.test(next) || countedStart.test(next);
    return (dependentStart.test(part) && !isRepeatedStart) || (conditionStart.test(part) && !isIndependent);
  });
  return isUnclear ? undefined : parts;
}
