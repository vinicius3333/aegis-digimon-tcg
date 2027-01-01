import type { Action } from "@aegis/shared/effects/ir/actions/action";

type Params = { actions: readonly Action[]; maxSecurity: number };

export function capSecurity({ actions, maxSecurity }: Params): Action[] | undefined {
  const last = actions.at(-1);
  return last?.kind === "SecurityManipulation" && last.op === "addTop" && last.source === "deck"
    ? [...actions.slice(0, -1), { ...last, maxSecurity }]
    : undefined;
}
