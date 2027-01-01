import type { Action } from "@aegis/shared/effects/ir/actions/action";

export function gatePaidChain(actions: Action[]): Action[] {
  const [first, ...others] = actions;
  if (first?.kind === "RawUnparsed" || !first?.condition || !first.cost || !first.abortOnDecline) {
    return actions;
  }
  if (others.length === 0) {
    return actions;
  }
  const { condition, cost, optional, abortOnDecline, ...paid } = first;
  const earlier = first.kind === "CostGatedBlock" ? first.actions : [paid as Action];
  const gated = [...earlier, ...others];
  return [{ kind: "CostGatedBlock", condition, cost, optional, abortOnDecline, actions: gated } as Action];
}
