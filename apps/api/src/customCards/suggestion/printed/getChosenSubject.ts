import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

const choosingKinds: ReadonlySet<Action["kind"]> = new Set([
  "Suspend",
  "Unsuspend",
  "ModifyDP",
  "GainKeyword",
  "Restrict",
  "DisableTimingEffect",
  "GrantCanAttackUnsuspended",
  "GrantStatic",
  "SetBaseDP",
  "StackTrashLock",
  "DeDigivolve",
  "TrashDigivolution",
]);

const actedKinds: ReadonlySet<Action["kind"]> = new Set(["Digivolve", "DnaDigivolve", "PlayWithoutCost"]);

export function getChosenSubject(actions: readonly Action[]): Target | undefined {
  const action = actions.at(-1);
  if (action && "bindResultAs" in action && action.bindResultAs && actedKinds.has(action.kind)) {
    const isMany = action.kind === "PlayWithoutCost" && action.target?.count !== 1;
    return { filter: { boundRef: action.bindResultAs }, count: isMany ? "all" : 1 };
  }
  if (action?.kind === "Suspend" && action.bindResultAs && action.scaling) {
    return { filter: { boundRef: action.bindResultAs, controller: action.target.filter.controller }, count: "all" };
  }
  if (action?.condition) {
    return undefined;
  }
  if (action?.kind === "PlaceUnder" && action.bindHostAs) {
    return { filter: { boundRef: action.bindHostAs }, count: 1 };
  }
  if (action?.kind === "SelectBind" && action.target.bindAs) {
    return { filter: {}, count: 1, fromSelectionRef: action.target.bindAs };
  }
  if (!action || !choosingKinds.has(action.kind) || !("target" in action)) {
    return undefined;
  }
  const target = action.target as Target | undefined;
  if (target?.isSelf || (target?.count === "all" && target.filter.suspended === undefined)) {
    return target;
  }
  return typeof target?.count === "number" ? { filter: {}, count: target.count, sameTarget: true } : undefined;
}
