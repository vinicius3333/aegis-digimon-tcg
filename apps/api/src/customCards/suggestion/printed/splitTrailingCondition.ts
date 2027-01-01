import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { LeadingClause } from "#api/customCards/suggestion/splitLeadingClause";

const trailing = /^(?<action>(?:(?!\band |\bif\b)[^,.:・"])+?) ?(?<condition>\bif [^,.:・"]+)$/;

export function splitTrailingCondition(clause: ClauseTemplate): LeadingClause | undefined {
  const { action, condition } = trailing.exec(clause.template)?.groups ?? {};
  return action && condition
    ? {
        part: SentencePart.CONDITION.value,
        lead: sliceClauseTemplate({ clause, start: clause.template.length - condition.length }),
        rest: sliceClauseTemplate({ clause, start: 0, end: action.length }),
      }
    : undefined;
}
