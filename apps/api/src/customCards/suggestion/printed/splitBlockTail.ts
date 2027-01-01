import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const search = String.raw`(?:if [^.,"・]{1,160},)?(?:you may )?search your security stack\b[^"・]*\bshuffle your security stack$`;
const choices = String.raw`(?:for (?:each|every) [^.:"・]{1,160},)?(?:you may )?activate # of the (?:following effects|effects below)[.:]? ?・`;
const repeated = String.raw`for (?:each|every) [^.:"・]{1,160},activate the (?:following effect|effect below)[.:]? ?・`;
const blockStart = new RegExp(
  String.raw`^[^"・]*?(?<link>(?:\.|(?<=>))(?:then,? ?)?)(?=${search}|${choices}|${repeated})`,
  "d",
);
const conditional = /^if\b/;
const laterLink = /then/;
const wholeLead = /^(?:by|if|when|whenever|while|for|during|until)\b/;

export function splitBlockTail(clause: ClauseTemplate): [ClauseTemplate, ClauseTemplate] | undefined {
  const [end, start] = blockStart.exec(clause.template)?.indices?.groups?.link ?? [];
  const isLater = conditional.test(clause.template) && laterLink.test(clause.template.slice(end, start));
  return end && start && (isLater || !wholeLead.test(clause.template))
    ? [sliceClauseTemplate({ clause, start: 0, end }), sliceClauseTemplate({ clause, start })]
    : undefined;
}
