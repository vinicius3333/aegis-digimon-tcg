import type { Action } from "@aegis/shared/effects/ir/actions/action";

export function watchBattleEnd(actions: readonly Action[]): Action {
  const resolved = JSON.parse(JSON.stringify(actions), (_, value: unknown) =>
    isSelfPlay(value) ? { ...value, from: ["trash"] } : value,
  ) as Action[];
  return { kind: "SubTrigger", event: "whenSecurityBattleEnded", once: true, actions: resolved };
}

function isSelfPlay(value: unknown): value is Extract<Action, { kind: "PlayWithoutCost" }> {
  const { kind, target } = (value ?? {}) as Partial<Extract<Action, { kind: "PlayWithoutCost" }>>;
  return kind === "PlayWithoutCost" && target?.isSelf === true;
}
