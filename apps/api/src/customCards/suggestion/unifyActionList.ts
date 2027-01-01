import { isFields } from "#api/customCards/suggestion/isFields";

type Fields = Record<string, unknown>;

const oppositeKinds: Readonly<Record<string, string>> = {
  youHave: "youHaveNone",
  youHaveNone: "youHave",
  opponentHas: "opponentHasNone",
  opponentHasNone: "opponentHas",
};

export function unifyActionList(actions: readonly unknown[]): unknown[] {
  return shareTargets(orderOpposites(unwrapPaidAction(actions).flatMap(unfoldBranch)));
}

function unwrapPaidAction(actions: readonly unknown[]): readonly unknown[] {
  const [block, ...others] = actions;
  const inner = isFields(block) && block.kind === "CostGatedBlock" ? block.actions : undefined;
  if (!isFields(block) || !Array.isArray(inner) || inner.length !== 1 || others.length > 0) {
    return actions;
  }
  const { actions: _, kind: __, ...payment } = block;
  return [{ ...payment, ...(inner[0] as Fields) }];
}

function orderOpposites(actions: readonly unknown[]): readonly unknown[] {
  const [first, second, ...others] = actions;
  const kind = getConditionKind(first);
  return kind.endsWith("None") && oppositeKinds[kind] === getConditionKind(second)
    ? [second, first, ...others]
    : actions;
}

function getConditionKind(action: unknown): string {
  return isFields(action) && isFields(action.condition) ? String(action.condition.kind) : "";
}

function unfoldBranch(action: unknown): unknown {
  if (!isFields(action) || action.kind !== "ConditionalBranch" || !Array.isArray(action.ifTrue)) {
    return action;
  }
  const { condition, ifFalse = [] } = action;
  const isOpen = [...action.ifTrue, ...(ifFalse as Fields[])].every((inner: Fields) => inner.condition === undefined);
  return isOpen && isFields(condition)
    ? [
        ...(ifFalse as Fields[]).map((inner) => ({ ...inner, condition: getOpposite(condition) })),
        ...action.ifTrue.map((inner: Fields) => ({ ...inner, condition })),
      ]
    : action;
}

function getOpposite(condition: Fields): Fields {
  const kind = oppositeKinds[String(condition.kind)];
  return kind === undefined ? { kind: "not", condition } : { ...condition, kind };
}

function shareTargets(actions: readonly unknown[]): unknown[] {
  const [first, next, ...others] = actions;
  if (!isFields(first) || !isFields(first.target) || typeof first.target.bindAs !== "string") {
    return [...actions];
  }
  const { bindAs, ...target } = first.target;
  const follow = (action: unknown): unknown =>
    isFields(action) && isFields(action.target) && isBoundTo({ target: action.target, name: bindAs })
      ? { ...action, target: { count: 1, filter: listOtherChecks(action.target.filter), sameTarget: true } }
      : action;
  if (first.kind !== "SelectBind") {
    return [{ ...first, target }, ...actions.slice(1).map(follow)];
  }
  return isFields(next) && isFields(next.target) && isBoundTo({ target: next.target, name: bindAs })
    ? [{ ...next, target }, ...others.map(follow)]
    : [...actions];
}

function listOtherChecks(filter: unknown): Fields {
  const { boundRef: _, controller: __, kind: ___, ...checks } = isFields(filter) ? filter : {};
  return checks;
}

function isBoundTo({ target, name }: { target: Fields; name: string }): boolean {
  return target.fromSelectionRef === name || (isFields(target.filter) && target.filter.boundRef === name);
}
