import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

const dependentStart = /^(?:when|whenever|if|while|for|during|by|until)\b/;

export function splitSentences(clause: ClauseTemplate): ClauseTemplate[] | undefined {
  const { template } = clause;
  const ends = [...template.matchAll(/\.(?=.)/g)].map(({ index }) => index);
  if (ends.length === 0 || ends.length >= suggestionLimits.chainPartsMax || template.includes("・")) {
    return undefined;
  }
  const parts = [...ends, template.length].map((end, position) =>
    sliceClauseTemplate({ clause, start: position === 0 ? 0 : (ends[position - 1] ?? 0) + 1, end }),
  );
  return parts.slice(0, -1).some((part) => dependentStart.test(part.template)) ||
    parts.at(-1)?.template.startsWith("by ")
    ? undefined
    : parts;
}
