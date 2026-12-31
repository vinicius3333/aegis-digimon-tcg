import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Params = { clause: ClauseTemplate; group: TimingGroup };
type Undelayed = { clause: ClauseTemplate; condition?: Condition };

const labelled = /^(?:if (?<condition>[^.:・"]*),|(?<lead>when(?:ever)? [^.:・"]*,))?<delay>\.?[・-]? ?(?=.)/;

export function removeDelayLabel({ clause, group }: Params): Undelayed | undefined {
  const label = labelled.exec(clause.template);
  const { lead, condition: printed } = label?.groups ?? {};
  const isContinuous = group === TimingGroup.CONTINUOUS.value;
  if (!label || isContinuous !== (lead !== undefined)) {
    return undefined;
  }
  if (lead) {
    return { clause: { template: `${lead}${clause.template.slice(label[0].length)}`, values: clause.values } };
  }
  const rest = sliceClauseTemplate({ clause, start: label[0].length });
  if (!printed) {
    return { clause: rest };
  }
  const start = "if ".length;
  const condition = readPrintedCondition(
    foldClause(sliceClauseTemplate({ clause, start, end: start + printed.length })),
  );
  return condition && { clause: rest, condition };
}
