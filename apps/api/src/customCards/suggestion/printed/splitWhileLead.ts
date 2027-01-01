import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hasSecondSubject } from "#api/customCards/suggestion/printed/hasSecondSubject";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { LeadingClause } from "#api/customCards/suggestion/splitLeadingClause";

const whileLead =
  /^while(?: |(?=\[\*\]))[^.:・"]*?(?:,(?!\[|(?:or|and|other than|in (?:one|any) of)\b)|(?<=\])(?=all of ))/;

export function splitWhileLead(clause: ClauseTemplate): LeadingClause | undefined {
  const [printed] = whileLead.exec(clause.template) ?? [];
  const changes = clause.template.slice(printed?.length);
  if (!printed || /\.(?=.)/.test(changes) || hasSecondSubject(changes)) {
    return undefined;
  }
  const lead = sliceClauseTemplate({ clause, start: 0, end: printed.length });
  return {
    part: SentencePart.CONDITION.value,
    lead: { ...lead, template: lead.template.replace(/^while/, "if").replace(/,$/, "") },
    rest: sliceClauseTemplate({ clause, start: printed.length }),
  };
}
