import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";

type Params = {
  actions: readonly Action[];
  scaling: Scaling;
  isRepeated: boolean;
  isTrailing: boolean;
  isOptional?: boolean;
};

const scaledAmounts: ReadonlySet<Action["kind"]> = new Set([
  "Draw",
  "GainMemory",
  "ModifyDP",
  "ModifySecurityDP",
  "PlayToken",
  "TrashDigivolution",
  "TrashTopDeck",
]);
const scaledTargets: ReadonlySet<Action["kind"]> = new Set([
  "DeDigivolve",
  "Delete",
  "Restrict",
  "Return",
  "Suspend",
  "Trash",
]);

export function applyScaling({
  actions,
  scaling,
  isRepeated,
  isTrailing,
  isOptional = false,
}: Params): Action[] | undefined {
  const isUnclear = isTrailing && new Set(actions.map(getPrintedTarget)).size > 1;
  if (isUnclear || actions.some((action) => action.scaling || action.condition || action.cost)) {
    return undefined;
  }
  const [choice, ...others] = actions;
  if (choice?.kind === "Modal") {
    return !isTrailing && choice.choose === 1 && !choice.chooseScaling && others.length === 0
      ? [{ ...choice, chooseScaling: scaling }]
      : undefined;
  }
  if (isOptional) {
    return choice && others.length === 0 && !choice.optional && isRepeatable(choice)
      ? [{ kind: "Modal", choose: 1, chooseScaling: scaling, options: [[choice]], optional: true }]
      : undefined;
  }
  if (isRepeated || actions.some(({ kind }) => kind === "PlayWithoutCost")) {
    const [action] = actions;
    return action && actions.length === 1 && isRepeatable(action)
      ? [{ kind: "RepeatPerCount", countSource: "youHave", countScaling: scaling, action }]
      : undefined;
  }
  return actions.every(isScalable)
    ? actions.map((action) => ({ ...(isTrailing ? action : shareAcrossDigimon(action)), scaling }) as Action)
    : undefined;
}

function shareAcrossDigimon(action: Action): Action {
  if (action.kind !== "TrashDigivolution" || !action.choose || action.target.count !== 1) {
    return action;
  }
  const { choose: _choose, ...shared } = action;
  return { ...shared, target: { ...action.target, count: "all" }, scope: "acrossDigimon" };
}

function getPrintedTarget(action: Action): string {
  return JSON.stringify("target" in action ? action.target : undefined);
}

function isRepeatable(action: Action): boolean {
  return action.kind === "PlayWithoutCost" ? action.payCost === false : isScalable(action);
}

function isScalable(action: Action): boolean {
  if (action.kind === "GainKeyword") {
    return action.keyword.keyword === "SecurityAttack";
  }
  if (action.kind === "SecurityManipulation") {
    return action.op === "addTop" || action.op === "trashTop";
  }
  if (scaledAmounts.has(action.kind)) {
    return !("amount" in action) || typeof action.amount === "number";
  }
  const target = scaledTargets.has(action.kind) && "target" in action ? action.target : undefined;
  return (
    typeof target === "object" &&
    "filter" in target &&
    (typeof target.count === "number" || action.kind === "DeDigivolve") &&
    !target.sameTarget &&
    !target.isSelf &&
    !target.fromSelectionRef &&
    !target.sourceRef
  );
}
