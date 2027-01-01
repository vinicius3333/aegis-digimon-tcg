import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const joint =
  /(?:,| |(?<=>))and(?: |(?=<))|,(?=(?:<(?:draw|recovery)\b|(?:delete|draw|gain|return|suspend|trash|unsuspend) )[^.,:"]{1,160}?(?: |>,?|,)and[ <])/g;

export function splitJoinedActions(clause: ClauseTemplate): [ClauseTemplate, ClauseTemplate][] {
  return [...clause.template.matchAll(joint)].map(({ 0: text, index }) => [
    sliceClauseTemplate({ clause, start: 0, end: index }),
    sliceClauseTemplate({ clause, start: index + text.length }),
  ]);
}
