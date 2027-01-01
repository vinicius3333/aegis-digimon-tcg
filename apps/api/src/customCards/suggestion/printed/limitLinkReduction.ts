import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Params = { frame: TimingFrame; actions: Action[] };

export function limitLinkReduction({ frame, actions }: Params): Action[] | undefined {
  if (actions.every(({ kind }) => kind !== "GrantLinkCostReduction")) {
    return actions;
  }
  const [frequency, ...others] = new Set(frame.effects.map((effect) => effect.frequency));
  if (others.length > 0 || (frequency && frequency !== "OncePerTurn")) {
    return undefined;
  }
  return actions.map((action) =>
    action.kind === "GrantLinkCostReduction" && frequency ? { ...action, oncePerTurn: true } : action,
  );
}
