import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { spareLeavingCard } from "#api/customCards/suggestion/printed/spareLeavingCard";

export function keepPreventedCard(watcher: Action): Action {
  if (watcher.kind !== "Replacement") {
    return watcher;
  }
  const [prevention, ...others] = watcher.actions ?? [];
  if (prevention?.kind !== "Prevent" || prevention.costOptions || others.length > 0) {
    return watcher;
  }
  const { cost, condition, optional } = prevention;
  const { sourceFilter } = watcher;
  const isAnotherCard = sourceFilter !== undefined && !sourceFilter.isSelfRef;
  return {
    ...watcher,
    mode: "prevent",
    target: isAnotherCard ? { filter: sourceFilter, count: 1 } : selfTarget,
    ...(condition && { condition }),
    ...(cost && { cost: isAnotherCard ? spareLeavingCard(cost) : cost }),
    ...(optional && { optional }),
    actions: [],
  } as Action;
}
