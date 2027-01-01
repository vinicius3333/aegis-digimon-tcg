import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Repeat } from "#api/customCards/suggestion/printed/splitRepeat";

type Params = { repeat: Repeat; actions: readonly Action[] };

const structuredKinds: ReadonlySet<Action["kind"]> = new Set([
  "ConditionalBranch",
  "CostGatedBlock",
  "Modal",
  "RepeatPerCount",
  "SubTrigger",
]);

export function repeatAction({ repeat, actions }: Params): Action[] | undefined {
  const [action, ...others] = actions;
  if (
    !action ||
    others.length > 0 ||
    structuredKinds.has(action.kind) ||
    action.cost ||
    action.condition ||
    action.scaling ||
    action.optional
  ) {
    return undefined;
  }
  if (repeat.count.times === 2) {
    return [action, action];
  }
  return [...(repeat.startsOnce ? [action] : []), { kind: "RepeatPerCount", ...repeat.count, action }];
}
