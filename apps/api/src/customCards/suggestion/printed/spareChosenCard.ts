import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";

const { value: chosen } = ComparedCard.CHOSEN;

export function spareChosenCard(actions: readonly Action[]): Action[] | undefined {
  const position = actions.findIndex((action) => action.kind === "SelectBind" && action.target.bindAs === chosen);
  const isUsed = JSON.stringify(actions).split(`"${chosen}"`).length > 2;
  if (position < 0 || isUsed) {
    return [...actions];
  }
  const [choice, next] = actions.slice(position, position + 2);
  const [chosenTarget, target] = [choice, next].map((action) =>
    action && "target" in action ? action.target : undefined,
  );
  const { excludeSelf, ...others } = target?.filter ?? {};
  const isLasting = next !== undefined && "duration" in next;
  return excludeSelf && !isLasting && target?.count === "all" && others.controller === chosenTarget?.filter?.controller
    ? actions.with(position + 1, {
        ...next,
        target: { ...target, filter: { ...others, excludeSelectionRef: chosen } },
      } as Action)
    : undefined;
}
