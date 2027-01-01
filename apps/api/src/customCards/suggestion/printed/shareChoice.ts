import type { Action } from "@aegis/shared/effects/ir/actions/action";

const freeKinds: ReadonlySet<Action["kind"]> = new Set(["Attack", "PlayWithoutCost"]);

export function shareChoice(actions: Action[]): Action[] {
  const [first, second, ...others] = actions;
  const isShared = first?.optional && !first.cost && !first.condition && others.length === 0;
  if (!isShared || !second || !freeKinds.has(second.kind) || second.optional || second.condition) {
    return actions;
  }
  const { optional: _, ...chosen } = first;
  return [{ kind: "Modal", choose: 1, options: [[chosen as Action, second]], optional: true }];
}
