import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";

export function listPaidCosts(cost: Cost): Cost[] {
  return cost.costs?.flatMap(listPaidCosts) ?? [cost];
}
