import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { LimitChange } from "#api/customCards/suggestion/printed/LimitChange";
import { raiseCostLimit } from "#api/customCards/suggestion/printed/raiseCostLimit";

type Params = { actions: readonly Action[]; change: LimitChange };
type Limited = Extract<Action, { kind: "DeDigivolve" | "Delete" | "Return" | "PlayWithoutCost" | "Suspend" }>;

const limitedKinds: ReadonlySet<Action["kind"]> = new Set([
  "DeDigivolve",
  "Delete",
  "Return",
  "PlayWithoutCost",
  "Suspend",
]);

export function applyLimitChange({ actions, change }: Params): Action[] | undefined {
  if (actions.length > 0 && actions.every((action) => action.kind === "SubTrigger")) {
    return changeEach({ lists: actions.map((action) => action.actions), change })?.map(
      (changed, position) => ({ ...actions[position], actions: changed }) as Action,
    );
  }
  const last = actions.at(-1);
  const changed = last && changeLast({ action: last, change });
  return changed && [...actions.slice(0, -1), changed];
}

type ListParams = { lists: readonly (readonly Action[])[]; change: LimitChange };

function changeEach({ lists, change }: ListParams): Action[][] | undefined {
  const changed = lists.flatMap((actions) => [applyLimitChange({ actions, change }) ?? []]);
  return changed.every((actions) => actions.length > 0) ? changed : undefined;
}

function isPlayOrUse(options: readonly (readonly Action[])[]): boolean {
  return (
    options.map((option) => option.map(({ kind }) => kind).join()).join("|") === "PlayWithoutCost|UseOptionWithoutCost"
  );
}

type ActionParams = { action: Action; change: LimitChange };

function changeLast({ action, change }: ActionParams): Action | undefined {
  if (action.kind === "CostGatedBlock") {
    const inner = applyLimitChange({ actions: action.actions, change });
    return inner && { ...action, actions: inner };
  }
  if (action.kind === "Modal" && (change.attribute === "paidCost" || isPlayOrUse(action.options))) {
    const options = changeEach({ lists: action.options, change });
    return options && { ...action, options };
  }
  if (change.attribute === "count") {
    return changeCount({ action, change });
  }
  if (change.attribute === "paidCost") {
    return reducePaidCost({ action, change });
  }
  if (change.condition) {
    return undefined;
  }
  if (action.kind === "UseOptionWithoutCost") {
    const isCapped = change.attribute === "playCost" && action.filter?.playCostLte !== undefined;
    const scaling = change.scaling && { ...change.scaling, bonus: change.amount };
    return isCapped && scaling ? { ...action, filter: { ...action.filter, playCostLteScaling: scaling } } : undefined;
  }
  if (change.attribute === "dpChange") {
    return action.kind === "ModifyDP" && action.amount < 0 && !action.scaling && change.scaling
      ? { ...action, scaling: { ...change.scaling, bonus: change.amount } }
      : undefined;
  }
  if (action.kind === "RevealAdd" && change.attribute === "playCost" && change.scaling) {
    return raiseRevealedCost({ action, amount: change.amount, scaling: change.scaling });
  }
  if (action.kind === "DeleteBudget" && change.attribute === "playCost" && !action.scaling) {
    return change.scaling
      ? { ...action, scaling: { ...change.scaling, budgetAdd: change.amount } }
      : { ...action, budget: action.budget + change.amount };
  }
  if (action.kind === "DeleteLevelBudget" && change.attribute === "level" && !action.scaling) {
    return change.scaling
      ? { ...action, scaling: { ...change.scaling, budgetAdd: change.amount } }
      : { ...action, baseBudget: action.baseBudget + change.amount };
  }
  if (action.kind === "PlayMultiple" && change.attribute === "playCost") {
    return changePlayBudget({ action, change });
  }
  const source = action.kind === "SecurityManipulation" ? action.source : undefined;
  const placed = typeof source === "object" ? source.filter.dp : undefined;
  if (change.attribute === "dp" && change.scaling && placed?.op === "lte" && placed.value !== undefined) {
    return { ...action, sourceDpCeilingScaling: { ...countInZone(change.scaling), amount: change.amount } } as Action;
  }
  if (action.kind === "PlaceUnder") {
    const isRaised = change.attribute === "level" && action.targetIsPermanent && !action.scaling;
    return isRaised && change.scaling && action.target.filter.levelComparison?.op === "lte"
      ? { ...action, scaling: { ...change.scaling, levelCeilingAdd: change.amount } }
      : undefined;
  }
  const paid = raiseCostLimit({ action, change });
  if (paid) {
    return paid;
  }
  if (!limitedKinds.has(action.kind)) {
    return undefined;
  }
  const limited = action as Limited;
  return change.scaling ? scaleLimit({ action: limited, change }) : raiseLimit({ action: limited, change });
}

type BudgetParams = { action: Extract<Action, { kind: "PlayMultiple" }>; change: LimitChange };

function changePlayBudget({ action, change: { amount, scaling } }: BudgetParams): Action | undefined {
  const { totalCost, totalCostScaling } = action;
  if (totalCost === undefined || totalCostScaling || amount < 0) {
    return undefined;
  }
  if (!scaling) {
    return { ...action, totalCost: totalCost + amount };
  }
  const { per, filter, unit } = countInZone(scaling);
  return filter && unit === "cards"
    ? { ...action, totalCostScaling: { base: totalCost, raise: amount, per, filter, unit } }
    : undefined;
}

type RevealedParams = { action: Extract<Action, { kind: "RevealAdd" }>; amount: number; scaling: Scaling };

function raiseRevealedCost({ action, amount, scaling }: RevealedParams): Action | undefined {
  const [slot, ...others] = action.add;
  const isLimited = slot?.to === "play" && slot.filter.playCostLte !== undefined && !slot.filter.playCostLteScaling;
  return isLimited && others.length === 0 && amount === 1
    ? { ...action, add: [{ ...slot, filter: { ...slot.filter, playCostLteScaling: scaling } }] }
    : undefined;
}

function reducePaidCost({ action, change: { amount, scaling, condition } }: ActionParams): Action | undefined {
  if (!("payCost" in action) || action.payCost !== true || amount >= 0 || (scaling && amount !== -1)) {
    return undefined;
  }
  if (action.kind === "Digivolve" && !action.reduceCostScaling && !condition) {
    return scaling
      ? { ...action, reduceCostScaling: scaling }
      : { ...action, reduceCost: (action.reduceCost ?? 0) - amount };
  }
  if (action.kind !== "PlayWithoutCost" && action.kind !== "UseOptionWithoutCost") {
    return undefined;
  }
  if (condition) {
    return action.kind === "PlayWithoutCost" && !action.reduceCostByIf
      ? { ...action, reduceCostByIf: { amount: -amount, condition } }
      : undefined;
  }
  if (!action.reduceCostByScaling) {
    return scaling
      ? { ...action, reduceCostByScaling: scaling }
      : { ...action, reduceCostBy: (action.reduceCostBy ?? 0) - amount };
  }
  return undefined;
}

function changeCount({ action, change: { amount, scaling, condition } }: ActionParams): Action | undefined {
  if (action.kind === "SecurityManipulation") {
    const isPlain = action.op === "trashTop" && action.amount !== undefined && !action.scaling && !action.upTo;
    return isPlain && scaling && !condition && amount > 0
      ? { ...action, scaling: { ...countInZone(scaling), bonus: amount } }
      : undefined;
  }
  const target = limitedKinds.has(action.kind) || action.kind === "PlaceUnder" ? (action as Limited).target : undefined;
  if (
    typeof target?.count !== "number" ||
    target.countModifier ||
    target.isSelf ||
    action.scaling ||
    (amount < 0 && !scaling)
  ) {
    return undefined;
  }
  const countModifier = { amount, ...(scaling && { scaling }), ...(condition && { condition }) };
  return { ...action, target: { ...target, countModifier } } as Action;
}

type LimitedParams = { action: Limited; change: LimitChange };

function raiseLimit({ action, change: { attribute, amount } }: LimitedParams): Action | undefined {
  const { filter } = action.target;
  if (attribute === "level" && filter.levelComparison?.op === "lte" && filter.levelComparison.value !== undefined) {
    const levelComparison = { ...filter.levelComparison, value: filter.levelComparison.value + amount };
    return withFilter({ action, filter: { ...filter, levelComparison } });
  }
  if (attribute === "dp" && filter.dp?.op === "lte" && filter.dp.value !== undefined) {
    return withFilter({ action, filter: { ...filter, dp: { ...filter.dp, value: filter.dp.value + amount } } });
  }
  return attribute === "playCost" && filter.playCostLte !== undefined
    ? withFilter({ action, filter: { ...filter, playCostLte: filter.playCostLte + amount } })
    : undefined;
}

function scaleLimit({ action, change: { attribute, amount, scaling } }: LimitedParams): Action | undefined {
  const { filter, totalDpCap } = action.target;
  if (!scaling || action.scaling) {
    return undefined;
  }
  const counted = countInZone(scaling);
  const isPlay = action.kind === "PlayWithoutCost";
  const isRemoval = action.kind === "Delete" || action.kind === "Return";
  if (attribute === "level" && filter.levelComparison?.op === "lte" && filter.levelComparison.value !== undefined) {
    if (isRemoval) {
      return { ...action, scaling: { ...scaling, levelCeilingAdd: amount } };
    }
    return amount === 1
      ? withFilter({ action, filter: { ...filter, levelComparison: { ...filter.levelComparison, scaling } } })
      : undefined;
  }
  if (attribute === "dp" && action.kind === "Delete" && totalDpCap !== undefined) {
    return { ...action, totalDpCapScaling: { ...counted, amount } };
  }
  if (attribute === "dp" && (isPlay || isRemoval) && filter.dp?.op === "lte" && filter.dp.value !== undefined) {
    return isPlay
      ? {
          ...action,
          dpCeilingModifier: { mode: amount > 0 ? "raiseCeiling" : "lowerCeiling", amount: Math.abs(amount), scaling },
        }
      : { ...action, dpCeilingScaling: { ...(scaling.unit === "security" ? scaling : counted), amount } };
  }
  if (attribute !== "playCost" || filter.playCostLte === undefined) {
    return undefined;
  }
  if (isPlay) {
    return withFilter({ action, filter: { ...filter, playCostLteScaling: { ...scaling, bonus: amount } } });
  }
  if (isRemoval && (counted.unit === "cards" || counted.unit === "digivolutionCardsOfFiltered")) {
    const { per, filter: held = {}, unit } = counted;
    return {
      ...action,
      playCostCeiling: { base: filter.playCostLte, raise: amount, per, filter: held, unit },
    } as Action;
  }
  return amount === 1 ? withFilter({ action, filter: { ...filter, playCostLteScaling: scaling } }) : undefined;
}

function countInZone(scaling: Scaling): Scaling {
  const { unit, filter } = scaling;
  if (filter?.distinctNames) {
    return scaling;
  }
  if (unit === "trash" || unit === "security") {
    return { ...scaling, filter: { ...filter, zone: unit }, unit: "cards" };
  }
  return unit === "digivolutionCardColors"
    ? { ...scaling, filter: { zone: "digivolutionCards", controllerDefault: "mine" }, unit: "colors" }
    : scaling;
}

type FilterParams = { action: Limited; filter: Limited["target"]["filter"] };

function withFilter({ action, filter }: FilterParams): Action {
  return { ...action, target: { ...action.target, filter } } as Action;
}
