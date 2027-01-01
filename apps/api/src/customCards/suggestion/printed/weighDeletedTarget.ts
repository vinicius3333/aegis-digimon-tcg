import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";

type Params = { condition: Condition; found: readonly Action[]; actions: readonly Action[] };

const weighedCard = "weighedDigimon";

export function weighDeletedTarget({ condition, found, actions }: Params): Action[] | undefined {
  const last = found.at(-1);
  const isPlain =
    last?.kind === "Delete" &&
    last.target.count === 1 &&
    !last.target.bindAs &&
    Object.keys(last).every((key) => key === "kind" || key === "target");
  if (!isPlain || actions.some((action) => action.condition)) {
    return undefined;
  }
  const chosen: Target = { filter: {}, count: 1, fromSelectionRef: weighedCard };
  const deletion: Action = { kind: "Delete", target: chosen };
  const isDeleted: Condition = { kind: "ifThisEffectActed" };
  const [only, ...others] = actions;
  const rewarded: Action[] =
    only && others.length === 0
      ? [{ ...only, condition: isDeleted } as Action]
      : [{ kind: "ConditionalBranch", condition: isDeleted, ifTrue: [...actions] }];
  return [
    ...found.slice(0, -1),
    { kind: "SelectBind", target: { ...last.target, bindAs: weighedCard } },
    { kind: "ConditionalBranch", condition, ifTrue: [deletion, ...rewarded], ifFalse: [deletion] },
  ];
}
