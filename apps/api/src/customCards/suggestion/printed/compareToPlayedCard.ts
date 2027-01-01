import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";

type Params = { action: Action; isLoose: boolean };

export function compareToPlayedCard({ action, isLoose }: Params): Action {
  const target = "target" in action ? action.target : undefined;
  const { relativeTo, ...filter } = target?.filter ?? {};
  const card = relativeTo?.selectionRef;
  const isPlayedCard = card === ComparedCard.PLAYED.value || (isLoose && card === ComparedCard.CHOSEN.value);
  return isPlayedCard && relativeTo?.attr === "level" && relativeTo.op === "lte"
    ? ({ ...action, target: { ...target, filter: { ...filter, levelLteTriggerSource: true } } } as Action)
    : action;
}
