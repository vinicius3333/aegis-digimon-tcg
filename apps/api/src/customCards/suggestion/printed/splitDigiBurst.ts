import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Params = { clause: ClauseTemplate; group: TimingGroup };
type DigiBurst = { amount: number; rest: ClauseTemplate };

const label = /^<digi-burst #>[.:,]? ?[・-]? ?(?=.)/;

export function splitDigiBurst({ clause, group }: Params): DigiBurst | undefined {
  const [printed] = label.exec(clause.template) ?? [];
  const [amount] = clause.values;
  return printed && typeof amount === "number" && amount > 0 && group !== TimingGroup.CONTINUOUS.value
    ? { amount, rest: sliceClauseTemplate({ clause, start: printed.length }) }
    : undefined;
}
