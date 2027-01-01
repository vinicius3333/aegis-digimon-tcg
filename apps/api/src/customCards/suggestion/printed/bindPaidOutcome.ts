import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectOutcome } from "#api/customCards/suggestion/printed/readEffectOutcome";

type Params = { outcome: EffectOutcome; action: Action | undefined };

export function bindPaidOutcome({ outcome, action }: Params): Action | undefined {
  const { kinds, bindResultAs } = outcome;
  const cost = action && "cost" in action && typeof action.cost === "object" ? action.cost : undefined;
  const effects = action?.kind === "CostGatedBlock" ? action.actions : [action];
  const isPaidCard = cost?.kind === "trash" && cost.target?.filter.zone === "hand" && cost.target.count === 1;
  return bindResultAs && isPaidCard && !effects.some((effect) => effect && kinds.includes(effect.kind))
    ? ({ ...action, cost: { ...cost, bindResultAs } } as Action)
    : undefined;
}
