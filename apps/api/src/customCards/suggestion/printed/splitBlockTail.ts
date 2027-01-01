import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const search = String.raw`(?:if [^.,"・]{1,160},)?(?:you may )?search your security stack\b[^"・]*\bshuffle your security stack$`;
const choices = String.raw`(?:for (?:each|every) [^.:"・]{1,160},)?(?:you may )?activate # of the (?:following effects|effects below)[.:]? ?・`;
const blockStart = new RegExp(String.raw`^[^"・]*?(?<link>(?:\.|(?<=>))(?:then,? ?)?)(?=${search}|${choices})`, "d");
const wholeLead = /^(?:by|if|when|whenever|while|for|during|until)\b/;

export function splitBlockTail(clause: ClauseTemplate): [ClauseTemplate, ClauseTemplate] | undefined {
  const [end, start] = blockStart.exec(clause.template)?.indices?.groups?.link ?? [];
  return end && start && !wholeLead.test(clause.template)
    ? [sliceClauseTemplate({ clause, start: 0, end }), sliceClauseTemplate({ clause, start })]
    : undefined;
}
