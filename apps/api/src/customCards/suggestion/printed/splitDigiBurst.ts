import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Params = { clause: ClauseTemplate; group: TimingGroup };
type DigiBurst = { amount: number; isUpTo: boolean; rest: ClauseTemplate };

const label = /^<digi-burst (?<limit>up to )?#>[.:,]? ?[・-]? ?(?=.)/;
const countedBurst = /\bfor (?:each|every) card trashed by this (?:card's )?effect(?=,|\.|$)/g;

export function splitDigiBurst({ clause, group }: Params): DigiBurst | undefined {
  const { 0: printed, groups } = label.exec(clause.template) ?? {};
  const [amount] = clause.values;
  if (!printed || typeof amount !== "number" || amount <= 0 || group === TimingGroup.CONTINUOUS.value) {
    return undefined;
  }
  const isUpTo = groups?.limit !== undefined;
  const rest = sliceClauseTemplate({ clause, start: printed.length });
  const counted = { ...rest, template: rest.template.replace(countedBurst, "for each paid card") };
  return { amount, isUpTo, rest: isUpTo ? counted : rest };
}
