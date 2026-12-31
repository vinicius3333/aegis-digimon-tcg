import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Params = { clause: ClauseTemplate; group: TimingGroup };

const labelled = /^(?<lead>when(?:ever)? [^.:・"]*,)?<delay>\.?[・-]? ?(?=.)/;

export function removeDelayLabel({ clause, group }: Params): ClauseTemplate | undefined {
  const label = labelled.exec(clause.template);
  const lead = label?.groups?.lead;
  const isContinuous = group === TimingGroup.CONTINUOUS.value;
  return label && isContinuous === (lead !== undefined)
    ? { template: `${lead ?? ""}${clause.template.slice(label[0].length)}`, values: clause.values }
    : undefined;
}
