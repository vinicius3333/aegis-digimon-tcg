import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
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
  "ReactivateEffect",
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
  const isUnclear = isTrailing && !isSharedPower(actions) && new Set(actions.map(getPrintedTarget)).size > 1;
  if (isUnclear || actions.some((action) => action.scaling || action.condition || action.cost)) {
    return undefined;
  }
  const [choice, ...others] = actions;
  if (isTrailing && choice?.kind === "Modal" && others.length === 0) {
    return scalePlayOrUse({ action: choice, scaling });
  }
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
  if (isRepeated && actions.length > 1) {
    return actions.every(
      (action) => action.kind === "ModifyDP" && isScalable(action) && isFreshChoice({ target: action.target }),
    )
      ? actions.map((action) => ({ kind: "RepeatPerCount", countSource: "youHave", countScaling: scaling, action }))
      : undefined;
  }
  if (isTrailing && others.length === 0 && choice?.kind === "PlayWithoutCost" && choice.reduceCostBy === 1) {
    const { reduceCostBy: _, ...play } = choice;
    return choice.payCost === true ? [{ ...play, reduceCostByScaling: scaling }] : undefined;
  }
  if (isRepeated || actions.some(({ kind }) => kind === "PlayWithoutCost")) {
    const [action] = actions;
    return action && actions.length === 1 && isRepeatable(action)
      ? [{ kind: "RepeatPerCount", countSource: "youHave", countScaling: scaling, action }]
      : undefined;
  }
  if (!isTrailing && choice?.kind === "PlaceUnder" && others.length === 0) {
    return scalePlacement({ action: choice, scaling });
  }
  if (choice?.kind === "Delete" && choice.target.filter.superlative) {
    return others.length === 0 && !scaling.usePaidCount && isScalable(choice)
      ? [{ kind: "RepeatPerCount", countSource: "youHave", countScaling: scaling, action: choice }]
      : undefined;
  }
  if (choice?.kind === "Unsuspend") {
    return others.length === 0 && !scaling.usePaidCount && isFreshChoice({ target: choice.target })
      ? [{ kind: "RepeatPerCount", countSource: "youHave", countScaling: scaling, action: choice }]
      : undefined;
  }
  const scalable = actions.map(recoverFromDeck);
  return scalable.every((action) => isScalable(action) || isOwnAlliance(action))
    ? scalable.map((action) =>
        isOwnAlliance(action)
          ? { kind: "RepeatPerCount", countSource: "youHave", countScaling: scaling, action }
          : ({ ...(isTrailing ? action : shareAcrossDigimon(action)), scaling } as Action),
      )
    : undefined;
}

type PlayOrUseParams = { action: Extract<Action, { kind: "Modal" }>; scaling: Scaling };

function scalePlayOrUse({ action, scaling }: PlayOrUseParams): Action[] | undefined {
  const options = action.options.map(([payment, ...others]) => {
    const isPaid = payment?.kind === "PlayWithoutCost" || payment?.kind === "UseOptionWithoutCost";
    if (!isPaid || others.length > 0 || payment.payCost !== true || payment.reduceCostBy !== 1) {
      return [];
    }
    const { reduceCostBy: _, ...unreduced } = payment;
    return [{ ...unreduced, reduceCostByScaling: scaling }];
  });
  return options.every((option) => option.length > 0) ? [{ ...action, options }] : undefined;
}

function isOwnAlliance(action: Action): boolean {
  return action.kind === "GainKeyword" && action.keyword.keyword === "Alliance" && action.target.isSelf === true;
}

function isSharedPower([first, second, ...others]: readonly Action[]): boolean {
  return (
    first?.kind === "ModifyDP" &&
    second?.kind === "ModifySecurityDP" &&
    others.length === 0 &&
    first.target.count === "all" &&
    first.target.filter.controller === second.controller &&
    first.amount === second.amount
  );
}

type PlacementParams = { action: Extract<Action, { kind: "PlaceUnder" }>; scaling: Scaling };

function scalePlacement({ action, scaling }: PlacementParams): Action[] | undefined {
  const { target, optional, targetIsPermanent, fromDeckTop } = action;
  const isPlain =
    optional && target.count === 1 && !target.upTo && !target.isSelf && !targetIsPermanent && !fromDeckTop;
  return isPlain && !scaling.usePaidCount
    ? [{ ...action, target: { ...target, count: 0, upTo: true, countModifier: { amount: 1, scaling } } }]
    : undefined;
}

function recoverFromDeck(action: Action): Action {
  return action.kind === "Recover" && typeof action.amount === "number" && !action.untilSecurityCount
    ? { kind: "SecurityManipulation", op: "addTop", controller: "mine", source: "deck", amount: action.amount }
    : action;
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
  if (action.kind === "CostModifier") {
    return action.existingPermanent === true;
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
    isFreshChoice({ target, allowsAll: action.kind === "DeDigivolve" })
  );
}

type FreshChoiceParams = { target: Target; allowsAll?: boolean };

function isFreshChoice({ target, allowsAll = false }: FreshChoiceParams): boolean {
  return (
    (allowsAll || typeof target.count === "number") &&
    !target.sameTarget &&
    !target.isSelf &&
    !target.fromSelectionRef &&
    !target.sourceRef
  );
}
