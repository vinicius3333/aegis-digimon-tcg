import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type PaidBudget = { base: ClauseTemplate; cost: ClauseTemplate; amount: number };

const raised = /\.(?<cost>by [^.]{1,200}?),add # to (?:the|this effect's) play cost maximum\.?$/;

export function splitPaidBudget(clause: ClauseTemplate): PaidBudget | undefined {
  const printed = raised.exec(clause.template);
  const cost = printed?.groups?.cost;
  const amount = clause.values.at(-1);
  if (!printed || !cost || typeof amount !== "number") {
    return undefined;
  }
  const start = printed.index + 1;
  return {
    base: sliceClauseTemplate({ clause, start: 0, end: printed.index }),
    cost: sliceClauseTemplate({ clause, start, end: start + cost.length }),
    amount,
  };
}
