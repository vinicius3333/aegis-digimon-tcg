import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";

type Params = { condition: Condition; action: Action | undefined };

export function getOutcomeCondition({ condition, action }: Params): Condition {
  if ((action?.kind === "Digivolve" || action?.kind === "DnaDigivolve") && condition.kind === "ifThisEffectActed") {
    return { kind: "ifThisEffectDigivolved" };
  }
  if (action?.kind !== "UseOptionWithoutCost") {
    return condition;
  }
  const used: Condition = { kind: "ifThisEffectUsed" };
  return condition.kind === "ifThisEffectActed" ? used : { kind: "not", condition: used };
}
