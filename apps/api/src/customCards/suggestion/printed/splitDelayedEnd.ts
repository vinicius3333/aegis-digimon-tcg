import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const turnEnd = /^at the (?:next )?end of your opponent's (?:next )?turn, ?/;
const earlierCard = /\b(?:it|its|that|them|they|this|those)\b/;

export function splitDelayedEnd(clause: ClauseTemplate): ClauseTemplate | undefined {
  const [lead] = turnEnd.exec(clause.template) ?? [];
  const rest = lead && sliceClauseTemplate({ clause, start: lead.length });
  return rest && !earlierCard.test(rest.template) ? rest : undefined;
}
