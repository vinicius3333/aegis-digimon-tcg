import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hasSecondSubject } from "#api/customCards/suggestion/printed/hasSecondSubject";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { LeadingClause } from "#api/customCards/suggestion/splitLeadingClause";

const tail = /,? ?\bwhile /g;
const pronoun = /^(?:it|its|they|their)\b/;

export function splitWhileTail(clause: ClauseTemplate): LeadingClause | undefined {
  const { template } = clause;
  const [printed, ...others] = template.matchAll(tail);
  if (!printed?.index || others.length > 0 || /[.:・"]/.test(template) || hasSecondSubject(template)) {
    return undefined;
  }
  const held = sliceClauseTemplate({ clause, start: printed.index + printed[0].length });
  const isSelf = template.startsWith("this digimon ");
  if (pronoun.test(held.template) && !(isSelf && held.template.startsWith("it "))) {
    return undefined;
  }
  return {
    part: SentencePart.CONDITION.value,
    lead: { ...held, template: `if ${held.template.replace(/^it /, "this digimon ")}` },
    rest: sliceClauseTemplate({ clause, start: 0, end: printed.index }),
  };
}
