import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Params = { frame: TimingFrame; actions: readonly Action[] };
type RestateParams = { value: unknown; isOnlyDeletion: boolean };

const liveStack =
  /"kind":"(?:selfDigivolution(?!StackHasTrait")\w+|selfHasInDigivolutionCards|selfLacksInDigivolutionCards|selfHasNoDigivolutionCards|stackHasSameLevelCards)"/;
const hadCards: Condition = { kind: "selfHadDigivolutionCards" };

export function askDeletedStack({ frame, actions }: Params): readonly Action[] | undefined {
  const deletions = frame.effects.filter(({ trigger }) => trigger === "OnDeletion");
  if (deletions.length === 0) {
    return actions;
  }
  const isOnlyDeletion = deletions.length === frame.effects.length;
  const asked = restateConditions({ value: actions, isOnlyDeletion }) as Action[];
  return liveStack.test(JSON.stringify(asked)) ? undefined : asked;
}

function restateConditions({ value, isOnlyDeletion }: RestateParams): unknown {
  if (Array.isArray(value)) {
    return value.map((child) => restateConditions({ value: child, isOnlyDeletion }));
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  const { kind, filter, value: count } = value as { kind?: unknown; filter?: Filter; value?: unknown };
  if (kind === "selfDigivolutionStackMatchesFilter" && filter) {
    const isStated = filter.nameOrTrait ?? filter.or ?? filter.and;
    return { ...value, kind: "selfDigivolutionStackHasTrait", filter: isStated ? filter : { and: [filter] } };
  }
  if (isOnlyDeletion && kind === "selfDigivolutionCountAtLeast" && count === 1) {
    return hadCards;
  }
  if (isOnlyDeletion && kind === "selfHasNoDigivolutionCards") {
    return { kind: "not", condition: hadCards };
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, restateConditions({ value: child, isOnlyDeletion })]),
  );
}
