import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { readEventCondition } from "#api/customCards/suggestion/printed/readEventCondition";
import { reframeTurn } from "#api/customCards/suggestion/reframeTurn";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Lead = { clause: ClauseTemplate; frame: TimingFrame };

const lead = /^(?:when(?:ever)?|if) this digimon (?:is|was|gets) (?<event>deleted(?<cause> [^,.]+)?), ?(?=.)/;

export function readSelfDeletionLead({ clause, frame }: Lead): Lead | undefined {
  const { 0: printed, groups } = lead.exec(clause.template) ?? {};
  const condition = groups?.cause
    ? readEventCondition(foldClause({ template: groups.event ?? "", values: [] }))
    : undefined;
  const reframed =
    printed && !(groups?.cause && !condition) && reframeTurn({ frame, trigger: "OnDeletion", condition });
  return reframed ? { clause: sliceClauseTemplate({ clause, start: printed.length }), frame: reframed } : undefined;
}
