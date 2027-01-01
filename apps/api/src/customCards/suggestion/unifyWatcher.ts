import { isDeepStrictEqual } from "node:util";
import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { isFields } from "#api/customCards/suggestion/isFields";
import { isWatchedSecuritySeat } from "#api/customCards/suggestion/isWatchedSecuritySeat";
import { keepPreventedCard } from "#api/customCards/suggestion/printed/keepPreventedCard";

type Fields = Record<string, unknown>;

const leaveCauses: Readonly<Record<string, string>> = { opponentEffect: "byOpponentEffect" };

export function unifyWatcher(watcher: Fields): Fields {
  if (watcher.kind === "Replacement") {
    return unifyReplacement(keepPreventedCard(watcher as unknown as Action) as unknown as Fields);
  }
  return watcher.kind === "SubTrigger" ? unifyTrigger(watcher) : watcher;
}

function unifyReplacement({ leaveCause, ...watcher }: Fields): Fields {
  const { target, optional, actions, ...prevention } = {
    ...watcher,
    ...(leaveCause !== undefined && { leaveCause: leaveCauses[String(leaveCause)] ?? leaveCause }),
  } as Fields;
  if (watcher.mode !== "prevent") {
    return moveIntoAction({ ...prevention, target, optional, actions });
  }
  const isDigivolving = watcher.digivolveFromTrash === true;
  const guarded = !isDigivolving && isFields(target) ? target.filter : undefined;
  const watched = watcher.sourceFilter ?? guarded;
  return {
    ...prevention,
    ...(watched !== undefined && { sourceFilter: watched }),
    ...((isDigivolving || (guarded !== undefined && !isSameCard(guarded, watched))) && { target }),
    ...(Array.isArray(actions) && actions.length > 0 && { actions }),
    ...(watcher.cost === undefined && optional !== undefined && { optional }),
  };
}

function isSameCard(guarded: unknown, watched: unknown): boolean {
  const isSelf = [guarded, watched].every((filter) => isFields(filter) && filter.isSelfRef === true);
  return isSelf || isDeepStrictEqual(guarded, watched);
}

function unifyTrigger({ sourceFilter, triggerFilter, ...printed }: Fields): Fields {
  const { watcher, watched } = unifyUsedOption({ watcher: printed, watched: sourceFilter ?? triggerFilter });
  return moveIntoAction({
    ...watcher,
    ...(isFields(watched) && Object.keys(watched).length > 0 && { sourceFilter: watched }),
    ...(sourceFilter !== undefined && triggerFilter !== undefined && { triggerFilter }),
    ...(isWatchedSecuritySeat({ ...watcher, sourceFilter }) && { fireCondition: undefined }),
  });
}

type UsedOption = { watcher: Fields; watched: unknown };

function unifyUsedOption({ watcher, watched }: UsedOption): UsedOption {
  if (watcher.event !== "whenOptionUsed") {
    return { watcher, watched };
  }
  const { fireCondition, ...others } = watcher;
  const { playCostGte, ...option } = isFields(watched) ? watched : ({} as Fields);
  const isCostGate = isFields(fireCondition) && fireCondition.kind === "triggerOptionCostAtLeast";
  const cost = isCostGate ? fireCondition.value : playCostGte;
  return {
    watcher: isCostGate ? others : watcher,
    watched: { ...(!isOwnOption(option) && option), ...(cost !== undefined && { playCostGte: cost }) },
  };
}

function moveIntoAction({ cost, optional, condition, fireCondition, ...watcher }: Fields): Fields {
  const [action, ...others] = Array.isArray(watcher.actions) ? (watcher.actions as unknown[]) : [];
  if (!isFields(action) || others.length > 0 || (cost !== undefined && action.cost !== undefined)) {
    return { ...watcher, cost, optional, condition, fireCondition };
  }
  const conditions = [fireCondition, condition, action.condition].flatMap(listConditions);
  const payment = cost ?? action.cost;
  return {
    ...watcher,
    actions: [
      {
        ...action,
        ...(payment !== undefined && { cost: payment }),
        ...((optional === true || payment !== undefined) && { optional: true }),
        condition: conditions.length > 1 ? { kind: "allOf", conditions } : conditions[0],
      },
    ],
  };
}

function listConditions(condition: unknown): unknown[] {
  if (!isFields(condition)) {
    return [];
  }
  return condition.kind === "allOf" && Array.isArray(condition.conditions)
    ? condition.conditions.flatMap(listConditions)
    : [condition];
}

function isOwnOption(filter: unknown): boolean {
  return (
    isFields(filter) &&
    filter.controller === "mine" &&
    JSON.stringify(filter.kind) === '["Option"]' &&
    Object.keys(filter).length === 2
  );
}
