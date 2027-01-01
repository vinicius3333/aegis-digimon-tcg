import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";

const colorLook = /"grant":"colorFromLastTrashed"/;
const hasTrashed: Condition = { kind: "bindingExists", ref: ComparedCard.TRASHED.value };

export function trashBeforeColors(action: Action): Action[] {
  const { cost, optional: _, abortOnDecline: __, ...effect } = action as Action & { abortOnDecline?: boolean };
  if (typeof cost !== "object" || cost.kind !== "trash" || !colorLook.test(JSON.stringify(effect))) {
    return [action];
  }
  const paid = effect.kind === "CostGatedBlock" ? effect.actions : [effect as Action];
  return [trashCard(cost), ...paid.map(requireTrash)];
}

function trashCard({ target, bindResultAs }: Cost): Action {
  return { kind: "Trash", target, bindResultAs, optional: true, effectTextPart: costMarks.acted } as Action;
}

function requireTrash(action: Action): Action {
  const condition = "condition" in action ? action.condition : undefined;
  return {
    ...action,
    condition: condition ? { kind: "allOf", conditions: [hasTrashed, condition] } : hasTrashed,
  } as Action;
}
