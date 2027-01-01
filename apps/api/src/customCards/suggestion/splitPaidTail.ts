import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const paidStart = /(?:\.(?:then,? ?)?|(?<=[>_])then,? ?)(?=by [a-z]+ing )/;
const wholeLead = /^(?:by|when|whenever|while|for|during|until)\b/;

export function splitPaidTail(clause: ClauseTemplate): [ClauseTemplate, ClauseTemplate] | undefined {
  const visible = hideQuotedText(clause.template);
  const link = paidStart.exec(visible);
  const isUnclear = visible.startsWith("if ") && !link?.[0].includes("then");
  return link && !isUnclear && !wholeLead.test(visible) && !visible.includes("・")
    ? [
        sliceClauseTemplate({ clause, start: 0, end: link.index }),
        sliceClauseTemplate({ clause, start: link.index + link[0].length }),
      ]
    : undefined;
}
