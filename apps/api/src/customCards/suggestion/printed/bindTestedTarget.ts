import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { testedTarget } from "#api/customCards/suggestion/printed/testedTarget";

const boundName = "testedDigimon";
const bindingKinds: ReadonlySet<Action["kind"]> = new Set(["GainKeyword", "ModifyDP", "Suspend", "Unsuspend"]);
const nestedKeys = ["actions", "ifFalse", "ifTrue"] as const;

export function bindTestedTarget(actions: readonly Action[]): Action[] | undefined {
  const bound = bindList(actions);
  return bound.some(isUnbound) ? undefined : bound;
}

function bindList(actions: readonly Action[]): Action[] {
  const known = actions.map(bindNested);
  const [tested, ...others] = known.flatMap((action, position) => (isUnbound(action) ? [position] : []));
  const chosen = known.slice(0, tested).findLastIndex(choosesTarget);
  const chooser = known[chosen];
  if (tested === undefined || others.length > 0 || !chooser || !isBinding(chooser)) {
    return known;
  }
  const target = { ...getTarget(chooser), bindAs: boundName };
  return known.map((action, position) => {
    if (position === chosen) {
      return { ...action, target } as Action;
    }
    return position === tested
      ? (JSON.parse(JSON.stringify(action).replaceAll(`"${testedTarget}"`, `"${boundName}"`)) as Action)
      : action;
  });
}

function bindNested(action: Action): Action {
  const lists = action as Partial<Record<(typeof nestedKeys)[number], Action[]>>;
  const bound = nestedKeys.flatMap((key) => (lists[key] ? [[key, bindList(lists[key])]] : []));
  return bound.length > 0 ? ({ ...action, ...Object.fromEntries(bound) } as Action) : action;
}

function isUnbound(action: Action): boolean {
  return JSON.stringify(action).includes(`"${testedTarget}"`);
}

function choosesTarget(action: Action): boolean {
  const target = getTarget(action);
  return target !== undefined && !target.sameTarget;
}

function isBinding(action: Action): boolean {
  const { count, isSelf, bindAs } = getTarget(action) ?? {};
  return bindingKinds.has(action.kind) && !action.condition && count === 1 && !isSelf && !bindAs;
}

function getTarget(action: Action): Target | undefined {
  return "target" in action ? (action.target as Target | undefined) : undefined;
}
