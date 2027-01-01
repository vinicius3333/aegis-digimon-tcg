import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";

type Params = { actions: readonly Action[]; cost: Cost; amount: number };

export function raisePaidBudget({ actions, cost, amount }: Params): Action[] | undefined {
  const [play, ...others] = actions;
  const budget = play?.kind === "PlayWithoutCost" ? play.target.totalPlayCostBudget : undefined;
  if (play?.kind !== "PlayWithoutCost" || budget === undefined || play.cost || play.condition || others.length > 0) {
    return undefined;
  }
  const { optional, ...usual } = play;
  const raised = budget + amount;
  const target = {
    ...usual.target,
    filter: { ...usual.target.filter, playCostLte: raised },
    totalPlayCostBudget: raised,
  };
  return [
    {
      kind: "Modal",
      choose: 1,
      options: [[usual], [{ ...usual, target, cost }]],
      ...(optional && { optional: true }),
    },
  ];
}
