import type { Action } from "@aegis/shared/effects/ir/actions/action";

type Params = { amount: number; actions: readonly Action[] };

export function payDigiBurst({ amount, actions }: Params): Action[] {
  const [paid] = actions;
  const isSingle = actions.length === 1 && !paid?.cost;
  return [
    {
      ...(isSingle ? paid : { kind: "CostGatedBlock", actions }),
      cost: {
        kind: "trash",
        target: { filter: { isSelfRef: true, zone: "digivolutionCards" }, count: amount },
        raw: `＜Digi-Burst ${amount}＞`,
      },
      optional: true,
      abortOnDecline: true,
    } as Action,
  ];
}
