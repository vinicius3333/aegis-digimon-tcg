import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

export function repeatTarget({
  target,
  position,
}: {
  target: Target;
  position: number;
}): Extract<Action, { kind: "ModifyDP" }>["target"] {
  const isChosen = position > 0 && target.count !== "all" && !target.isSelf && target.sourceRef === undefined;
  return isChosen ? { filter: {}, count: target.count, sameTarget: true } : target;
}
