import type { Action } from "@aegis/shared/effects/ir/actions/action";

type Params = { amount: number; isUpTo: boolean; actions: readonly Action[] };

export function payDigiBurst({ amount, isUpTo, actions }: Params): Action[] | undefined {
  const [paid] = actions;
  const isSingle = actions.length === 1 && !paid?.cost;
  if (!isSingle && JSON.stringify(actions).includes('"usePaidCount"')) {
    return undefined;
  }
  return [
    {
      ...(isSingle ? paid : { kind: "CostGatedBlock", actions }),
      cost: {
        kind: "trash",
        target: {
          filter: { isSelfRef: true, zone: "digivolutionCards" },
          count: amount,
          ...(isUpTo && { upTo: true, minimum: 1 }),
        },
        raw: `＜Digi-Burst ${isUpTo ? "up to " : ""}${amount}＞`,
      },
      optional: true,
      abortOnDecline: true,
    } as Action,
  ];
}
