import type { Action, Cost, Target } from "@aegis/shared";

interface Params {
  action: Action;
  cost: Cost;
}

const LOOSE_ZONES: ReadonlySet<string> = new Set(["hand", "trash"]);

function isSourceTarget(target: Partial<Target> | undefined): boolean {
  return target?.isSelf === true || target?.filter?.isSelfRef === true;
}

export function excludeMovedCardFromCost({ action, cost }: Params): Cost {
  const target = cost.target;
  if (target === undefined || isSourceTarget(target)) {
    return cost;
  }
  const zones = [target.filter.zone, target.from].flat();
  const movesSource =
    isSourceTarget("target" in action ? (action.target as Target | undefined) : undefined) ||
    isSourceTarget("into" in action ? (action.into as Target | undefined) : undefined);
  if (!movesSource || !zones.some((zone) => zone !== undefined && LOOSE_ZONES.has(zone))) {
    return cost;
  }
  return { ...cost, target: { ...target, filter: { ...target.filter, excludeSelf: true } } };
}
