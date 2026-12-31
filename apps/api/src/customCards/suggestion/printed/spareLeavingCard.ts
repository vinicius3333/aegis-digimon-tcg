import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";

export function spareLeavingCard(cost: Cost): Cost {
  return cost.target?.filter.excludeSelf
    ? { ...cost, target: { ...cost.target, filter: { ...cost.target.filter, excludeLeavingSubject: true } } }
    : cost;
}
