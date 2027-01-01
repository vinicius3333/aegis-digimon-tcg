import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const peek =
  /^look at the top card of your security stack(?:\. ?|, ?| )(?:and |then,? )?you may add (?:it|that card) to (?:your|the) hand(?:(?<link>\.if you do, ?| to )(?=.)|\.?$)/;
const laterSentence = /[.>](?:then\b|(?=.))/;

export function splitSecurityPeek(clause: ClauseTemplate): { added: ClauseTemplate | undefined } | undefined {
  const [printed, link] = peek.exec(clause.template) ?? [];
  if (!printed) {
    return undefined;
  }
  const added = link ? sliceClauseTemplate({ clause, start: printed.length }) : undefined;
  return added && laterSentence.test(added.template.replace(/\.$/, "")) ? undefined : { added };
}
