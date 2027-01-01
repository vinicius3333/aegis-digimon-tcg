import type { Action } from "@aegis/shared/effects/ir/actions/action";

export function gatherLeavingCards(watcher: Action): Action {
  const [placement, ...others] = (watcher.kind === "Replacement" && watcher.actions) || [];
  const source = placement?.kind === "SecurityManipulation" ? placement.source : undefined;
  if (watcher.kind !== "Replacement" || others.length > 0 || typeof source !== "object" || !("filter" in source)) {
    return watcher;
  }
  const { sourceFilter } = watcher;
  return source.filter.useTriggerSource && sourceFilter
    ? ({
        ...watcher,
        affectsAll: true,
        target: { filter: sourceFilter, count: "all" },
        actions: [{ ...placement, source: { ...source, filter: { ...sourceFilter, ...source.filter } } }],
      } as Action)
    : watcher;
}
