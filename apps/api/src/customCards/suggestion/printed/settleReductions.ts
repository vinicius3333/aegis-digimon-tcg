import type { Action } from "@aegis/shared/effects/ir/actions/action";

const costEvents: ReadonlySet<string> = new Set(["wouldBePlayed", "wouldDigivolve"]);

export function settleReductions(watcher: Action): Action | undefined {
  if (watcher.kind !== "Replacement" || !costEvents.has(watcher.event)) {
    return watcher;
  }
  const { actions = [], ...event } = watcher;
  const [branch] = actions;
  if (actions.some((action) => "dynamicFrom" in action && action.cost?.kind !== "deleteOwn")) {
    return undefined;
  }
  if (actions.some(countsNewColors)) {
    return actions.length === 1 && branch ? countNewColors({ watcher, reduction: branch }) : undefined;
  }
  if (!actions.some(hidesReduction)) {
    return watcher;
  }
  const usual = branch?.kind === "ConditionalBranch" ? getOptionalAmount(branch.ifFalse) : undefined;
  const raised = branch?.kind === "ConditionalBranch" ? getOptionalAmount(branch.ifTrue) : undefined;
  if (watcher.event !== "wouldBePlayed" || actions.length > 1 || usual === undefined || raised === undefined) {
    return undefined;
  }
  return {
    ...event,
    mode: "reduceCost",
    optional: true,
    amountChoices: [{ amount: usual }, { amount: raised, condition: branch?.condition }],
  };
}

function countsNewColors(action: Action): boolean {
  return isReduction(action) && "scaling" in action && action.scaling?.unit === "colors";
}

type NewColorsParams = { watcher: Action; reduction: Action };

function countNewColors({ watcher, reduction }: NewColorsParams): Action {
  const { scaling, ...change } = reduction;
  return { ...watcher, actions: [change], scaling } as Action;
}

function hidesReduction(action: Action): boolean {
  if (action.kind === "ConditionalBranch") {
    return [...action.ifTrue, ...(action.ifFalse ?? [])].some(isReduction);
  }
  if (action.kind === "Modal") {
    return action.options.flat().some(isReduction);
  }
  return action.kind === "CostGatedBlock" && action.actions.some(isReduction);
}

function isReduction(action: Action): boolean {
  return action.kind === "CostModifier" || (action.kind === "Replacement" && action.mode === "reduceCost");
}

function getOptionalAmount(actions: Action[] | undefined): number | undefined {
  const [reduction, ...others] = actions ?? [];
  const isPlain =
    others.length === 0 &&
    reduction?.kind === "Replacement" &&
    reduction.mode === "reduceCost" &&
    reduction.optional &&
    !reduction.cost &&
    !reduction.condition;
  return isPlain ? reduction.amount : undefined;
}
