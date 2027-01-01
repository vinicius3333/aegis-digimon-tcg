import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { reframeTurn } from "#api/customCards/suggestion/reframeTurn";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Lead = { clause: ClauseTemplate; frame: TimingFrame };

const lead = /^when(?:ever)? this digimon deletes another digimon, ?(?=.)/;

export function readDeleterLead({ clause, frame }: Lead): Lead | undefined {
  const [printed] = lead.exec(clause.template) ?? [];
  const condition: Condition = {
    kind: "allOf",
    conditions: [
      { kind: "triggerDeleterIsSelf" },
      { kind: "triggerDeletedMatchesFilter", filter: { kind: ["Digimon"] } },
    ],
  };
  const reframed = printed && reframeTurn({ frame, trigger: "OnDestroyedAnyone", condition });
  return reframed ? { clause: sliceClauseTemplate({ clause, start: printed.length }), frame: reframed } : undefined;
}
