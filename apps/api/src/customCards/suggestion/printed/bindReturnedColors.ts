import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { returnedCardColors } from "#api/customCards/suggestion/printed/returnedCardColors";

const nestedKeys = ["actions", "gainedActions", "ifFalse", "ifTrue", "options"] as const;
const countsColors = `"countSource":"${returnedCardColors}"`;
const matchesColor = '"sameColorAsReturned":true';

export function bindReturnedColors(actions: readonly Action[]): Action[] | undefined {
  const bound = actions.map(bindAction);
  const known = bound.filter((action) => action !== undefined);
  return known.length === actions.length ? known : undefined;
}

function bindAction(action: Action): Action | undefined {
  const text = JSON.stringify(action);
  const isCounted = text.includes(countsColors);
  const isMatched = text.includes(matchesColor);
  if (!isCounted && !isMatched) {
    return action;
  }
  const cost = typeof action.cost === "object" ? action.cost : undefined;
  if (action.kind === "SubTrigger" && !cost) {
    const inner = bindReturnedColors(action.actions);
    return inner && { ...action, actions: inner };
  }
  const isOwnPlay = action.kind === "PlayWithoutCost" && !nestedKeys.some((key) => key in action);
  if (!cost || !returnsFromTrash(cost) || (isMatched && !(isOwnPlay && cost.target?.count === 1))) {
    return undefined;
  }
  return isCounted ? ({ ...action, cost: { ...cost, trackColors: returnedCardColors } } as Action) : action;
}

function returnsFromTrash({ kind, target }: Cost): boolean {
  return kind === "return" && target?.filter.zone === "trash";
}
