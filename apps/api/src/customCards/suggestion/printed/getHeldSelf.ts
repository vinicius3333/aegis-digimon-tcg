import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

export function getHeldSelf(actions: readonly Action[]): Target | undefined {
  const action = actions.at(-1);
  const done = action?.kind === "ConditionalBranch" && !action.ifFalse ? action.ifTrue.at(-1) : action;
  const target = done && "target" in done ? (done.target as Target | undefined) : undefined;
  return target?.isSelf ? selfTarget : undefined;
}
