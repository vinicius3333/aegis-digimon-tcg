import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Alternative = Record<"condition" | "met" | "unmet", ClauseTemplate>;

const alternative =
  /^(?<condition>if(?: |(?=\[))[^.,・"]+),(?<met>(?!you may\b)[^.・"]+?)(?:\.|(?<=>))(?:otherwise|if not|if there (?:isn't|aren't)),? ?(?<unmet>[^.・"]+)\.?$/d;

export function splitOtherwise(clause: ClauseTemplate): Alternative | undefined {
  const { condition, met, unmet } = alternative.exec(clause.template)?.indices?.groups ?? {};
  const slice = ([start, end]: [number, number]) => sliceClauseTemplate({ clause, start, end });
  return condition && met && unmet ? { condition: slice(condition), met: slice(met), unmet: slice(unmet) } : undefined;
}
