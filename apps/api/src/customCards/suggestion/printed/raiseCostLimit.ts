import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { LimitChange } from "#api/customCards/suggestion/printed/LimitChange";

type Params = { action: Action; change: LimitChange };

export function raiseCostLimit({ action, change }: Params): Action | undefined {
  const cost = "cost" in action && typeof action.cost === "object" ? action.cost : undefined;
  const { target } = cost ?? {};
  const level = target?.filter.levelComparison;
  const isRaised = change.attribute === "level" && change.amount === 1 && change.scaling && !change.condition;
  const isLimited = level?.op === "lte" && typeof level.value === "number" && !level.scaling;
  const hasOwnLimit = "target" in action && action.target?.filter?.levelComparison !== undefined;
  return cost?.kind === "deleteOwn" && target && isRaised && isLimited && !hasOwnLimit
    ? ({
        ...action,
        cost: {
          ...cost,
          target: {
            ...target,
            filter: { ...target.filter, levelComparison: { ...level, scaling: change.scaling } },
          },
        },
      } as Action)
    : undefined;
}
