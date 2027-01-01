import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

type Params = {
  target: Target;
  trigger: string | undefined;
  actions: Action[] | undefined;
  libraryName: string | undefined;
  duration: EffectDurationRef | undefined;
};

export function grantEffect({ target, trigger, actions, libraryName, duration }: Params): Action | undefined {
  const laterEntrants = duration && target.count === "all" ? { includeLaterEntrants: true } : {};
  if (duration && trigger && actions) {
    return {
      kind: "GainTriggeredEffect",
      target,
      gainedTrigger: trigger,
      gainedActions: actions,
      duration,
      ...laterEntrants,
    };
  }
  if (libraryName && duration && !libraryName.startsWith("[")) {
    return {
      kind: "GrantStatic",
      target,
      grant: "effects",
      tokens: [libraryName],
      duration,
      ...laterEntrants,
    } as Action;
  }
  if (libraryName?.startsWith("[") && (duration || target.count === "all")) {
    return {
      kind: "GrantAuraToOpponents",
      target,
      effectText: libraryName,
      ...(duration && { duration }),
      ...laterEntrants,
    } as Action;
  }
  const isOwnGroup = target.count === "all" && target.filter.controller === "mine";
  const isWatchable = trigger === "onDeletionOf" || trigger === "whenAttacking";
  return !duration && isOwnGroup && isWatchable && actions && !JSON.stringify(actions).includes('"isSelf')
    ? { kind: "SubTrigger", event: trigger, sourceFilter: target.filter, actions }
    : undefined;
}
