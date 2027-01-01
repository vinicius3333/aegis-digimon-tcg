import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { AuraAction } from "@aegis/shared/effects/ir/actions/statics";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";

const auraRestrictions: ReadonlySet<string> = new Set([
  "attack",
  "attackOnlySuspendedDigimon",
  "attackPlayers",
  "attackTargetChange",
  "beDeleted",
  "beDeletedInBattle",
  "block",
  "cantAttackDigimon",
  "cantBeBlocked",
  "unsuspend",
]);

type Params = { action: Action; condition: Condition };

const gatedKinds: ReadonlySet<Action["kind"]> = new Set([
  "CannotIgnoreDigivolutionRequirements",
  "DisableSecurityEffect",
  "DisableTimingEffect",
  "DeletionMaxDpModifier",
  "GainKeyword",
  "GrantCanAttackUnsuspended",
  "GrantStatic",
  "GrantVortexCanAttackPlayers",
  "MinDpFloor",
  "ModifyDP",
  "ModifySecurityDP",
  "Replacement",
  "Restrict",
  "RestrictCostReduction",
  "RestrictMemoryGain",
  "RestrictPlay",
  "SetTurnEndMemory",
  "StackTrashLock",
]);

export function gateLastingAction({ action, condition: gate }: Params): Action[] | undefined {
  if (!gatedKinds.has(action.kind)) {
    return undefined;
  }
  if (action.kind === "Restrict" && action.restriction === "attackOrBlock") {
    return (["attack", "block"] as const).flatMap(
      (restriction) => gateLastingAction({ action: { ...action, restriction }, condition: gate }) ?? [],
    );
  }
  const { condition: inner } = action;
  const condition: Condition = inner ? { kind: "allOf", conditions: [gate, inner] } : gate;
  const effect = getAuraEffect(action);
  if (effect && "target" in action && action.target) {
    return [{ kind: "Aura", target: action.target, effect, while: condition } as AuraAction];
  }
  return [{ ...action, ...(action.kind === "Restrict" ? { while: condition } : { condition }) } as Action];
}

function getAuraEffect(action: Action): AuraAction["effect"] | undefined {
  if (action.scaling) {
    return undefined;
  }
  if (action.kind === "ModifyDP" && typeof action.amount === "number") {
    return { kind: "modifyDP", amount: action.amount };
  }
  if (action.kind === "GainKeyword" && action.keyword.keyword !== "Link") {
    return { kind: "keyword", keyword: action.keyword };
  }
  return action.kind === "Restrict" &&
    auraRestrictions.has(action.restriction) &&
    !action.byOpponentEffectsOnly &&
    !action.fromSourceKind &&
    !action.whileMatchesTargetFilter
    ? ({ kind: "restriction", restriction: action.restriction } as AuraAction["effect"])
    : undefined;
}
