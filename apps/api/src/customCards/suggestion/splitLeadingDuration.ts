import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const leadingDuration =
  /^(until (?:your opponent's|their|your) turn ends|until the end of (?:your opponent's|their|your)(?: next)? turn|for the turn|for this attack)(?:, ?| (?=#))(?=[^.]+$)/;

export function splitLeadingDuration(clause: ClauseTemplate): { duration: string; rest: ClauseTemplate } | undefined {
  const [lead, duration] = leadingDuration.exec(clause.template) ?? [];
  return lead === undefined || duration === undefined
    ? undefined
    : { duration, rest: sliceClauseTemplate({ clause, start: lead.length }) };
}
