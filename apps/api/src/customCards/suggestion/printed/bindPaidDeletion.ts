import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Fallback } from "#api/customCards/suggestion/printed/splitFallback";

type Params = { fallback: Fallback; actions: readonly Action[] | undefined };
type Bound = { fallback: Fallback; actions: Action[] };

const deletedDigimon = "deletedDigimon";

export function bindPaidDeletion({ fallback, actions = [] }: Params): Bound | undefined {
  const action = actions.at(-1);
  const cost = action && "cost" in action && typeof action.cost === "object" ? action.cost : undefined;
  const { condition, seat } = fallback;
  const isPaid = cost?.kind === "deleteOwn" && cost.target?.filter.controller === "mine" && cost.target.count === 1;
  const deletesRival = action?.kind === "Delete" && action.target.filter.controller === "opponent";
  if (condition.kind !== "lastDeletedMatchesFilter" || seat !== "mine" || !isPaid || !deletesRival) {
    return undefined;
  }
  const { controller: _, ...filter } = condition.filter ?? {};
  return {
    fallback: {
      ...fallback,
      condition: { kind: "bindingContains", ref: deletedDigimon, filter },
      bindResultAs: deletedDigimon,
    },
    actions: [...actions.slice(0, -1), { ...action, cost: { ...cost, bindResultAs: deletedDigimon } } as Action],
  };
}
