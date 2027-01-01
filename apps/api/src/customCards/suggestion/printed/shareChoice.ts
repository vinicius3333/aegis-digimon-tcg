import type { Action } from "@aegis/shared/effects/ir/actions/action";

export function shareChoice(actions: Action[]): Action[] {
  const [first, ...rest] = actions;
  const isShared = first?.optional && !first.cost && !first.condition;
  if (!isShared || rest.length === 0 || rest.some((action) => action.optional || action.condition)) {
    return actions;
  }
  const { optional: _, ...chosen } = first;
  return [{ kind: "Modal", choose: 1, options: [[chosen as Action, ...rest]], optional: true }];
}
