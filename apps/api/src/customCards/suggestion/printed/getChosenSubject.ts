import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

const choosingKinds: ReadonlySet<Action["kind"]> = new Set([
  "Suspend",
  "Unsuspend",
  "ModifyDP",
  "GainKeyword",
  "Restrict",
  "DeDigivolve",
  "TrashDigivolution",
]);

export function getChosenSubject(actions: readonly Action[]): Target | undefined {
  const action = actions.at(-1);
  if (action?.kind === "PlayWithoutCost" && action.bindResultAs) {
    return { filter: { boundRef: action.bindResultAs }, count: 1 };
  }
  if (!action || !choosingKinds.has(action.kind) || !("target" in action)) {
    return undefined;
  }
  const target = action.target as Target | undefined;
  if (target?.isSelf) {
    return target;
  }
  return target?.count === 1 ? { filter: {}, count: 1, sameTarget: true } : undefined;
}
