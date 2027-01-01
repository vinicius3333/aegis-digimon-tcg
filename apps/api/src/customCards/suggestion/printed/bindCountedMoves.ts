import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import { CountedMove } from "#api/customCards/suggestion/printed/CountedMove";

type Counted = Scaling | (Condition & { countSource: string });

const { ADDED, ANY, DELETED, PLACED, PLAYED, RETURNED, SECURITY_TRASHED, SUSPENDED, TRASHED } = CountedMove;
const moveKinds: Readonly<Partial<Record<Action["kind"], CountedMove>>> = {
  Delete: DELETED.value,
  DeleteByDPBudget: DELETED.value,
  PlaceUnder: PLACED.value,
  Return: RETURNED.value,
  Suspend: SUSPENDED.value,
  Trash: TRASHED.value,
  TrashDigivolution: TRASHED.value,
  TrashTopDeck: TRASHED.value,
};
const costMoves: Readonly<Record<string, CountedMove>> = {
  place: PLACED.value,
  return: RETURNED.value,
  suspend: SUSPENDED.value,
  trash: TRASHED.value,
};
const receipts: Readonly<Partial<Record<CountedMove, string>>> = {
  [DELETED.value]: "deletedByThisEffect",
  [SUSPENDED.value]: "suspendedByThisEffect",
};
const moves: ReadonlySet<unknown> = new Set(Object.values(CountedMove).map(({ value }) => value));
const nestedKeys = ["actions", "gainedActions", "ifFalse", "ifTrue"] as const;

export function bindCountedMoves(actions: readonly Action[]): Action[] | undefined {
  const bound: Action[] = [];
  for (const written of actions) {
    const action = bindNested(written);
    if (!action) {
      return undefined;
    }
    const [counted, ...others] = listCounted(omitNested(action));
    if (!counted) {
      bound.push(action);
      continue;
    }
    if (others.some((other) => !isSameCount({ counted, other }))) {
      return undefined;
    }
    const paid = isScaling(counted) ? countPaid({ action, scaling: counted }) : undefined;
    if (paid) {
      bound.push(paid);
      continue;
    }
    const position = bound.findLastIndex((before) => isCountedMove({ before, counted }));
    const source = bound[position];
    const isBefore = counted.countSource !== ANY.value || position === bound.length - 1;
    const tracked = source && isBefore ? countSource({ source, counted }) : undefined;
    if (!tracked) {
      return undefined;
    }
    bound[position] = tracked.source;
    bound.push(replaceCounted({ value: action, count: tracked.count }) as Action);
  }
  return bound;
}

function bindNested(action: Action): Action | undefined {
  let bound = action;
  for (const key of nestedKeys) {
    const written = (action as Partial<Record<typeof key, Action[]>>)[key];
    const inner = written && bindCountedMoves(written);
    if (written && !inner) {
      return undefined;
    }
    bound = inner ? ({ ...bound, [key]: inner } as Action) : bound;
  }
  if (bound.kind !== "Modal") {
    return bound;
  }
  const options = bound.options.map(bindCountedMoves);
  const known = options.filter((option) => option !== undefined);
  return known.length === options.length ? { ...bound, options: known } : undefined;
}

function omitNested(action: Action): object {
  return Object.fromEntries(
    Object.entries(action).filter(([key]) => key !== "options" && !nestedKeys.some((known) => known === key)),
  );
}

function listCounted(value: unknown): Counted[] {
  if (typeof value !== "object" || value === null) {
    return [];
  }
  return isCounted(value) ? [value] : Object.values(value).flatMap(listCounted);
}

function isCounted(value: object): value is Counted {
  const isCount =
    ("unit" in value && value.unit === "namedCount") || ("kind" in value && value.kind === "namedCountAtLeast");
  return isCount && "countSource" in value && moves.has(value.countSource);
}

function isScaling(counted: Counted): counted is Scaling {
  return "unit" in counted;
}

function isSameCount({ counted, other }: Record<"counted" | "other", Counted>): boolean {
  return (
    !isScaling(counted) &&
    !isScaling(other) &&
    counted.countSource === other.countSource &&
    JSON.stringify(counted.filter) === JSON.stringify(other.filter)
  );
}

type ScaledParams = { action: Action; scaling: Scaling };

function countPaid({ action, scaling }: ScaledParams): Action | undefined {
  const { cost } = action;
  if (typeof cost !== "object" || action.scaling !== scaling) {
    return undefined;
  }
  const { per, filter, countSource: counted } = scaling;
  const move = costMoves[cost.kind];
  const isSame = move !== undefined && (counted === ANY.value || counted === move);
  return isSame && covers({ printed: filter, actual: cost.target?.filter })
    ? ({ ...action, scaling: { per, unit: "cards", usePaidCount: true } } as Action)
    : undefined;
}

function isCountedMove({ before, counted }: { before: Action; counted: Counted }): boolean {
  if (counted.countSource === PLAYED.value) {
    return before.kind === "RevealAdd";
  }
  if (counted.countSource === SECURITY_TRASHED.value) {
    const zones = before.kind === "Trash" ? before.target.filter.zone : undefined;
    const isStackTrashed = before.kind === "SecurityManipulation" && before.op === "trashTop";
    return isStackTrashed || (Array.isArray(zones) && zones.includes("security"));
  }
  const move = getMove(before);
  return move !== undefined && (counted.countSource === ANY.value || counted.countSource === move);
}

function getMove(action: Action): CountedMove | undefined {
  if (action.kind === "SecurityManipulation") {
    const isPlaced = typeof action.source === "object" && action.source.filter.zone !== undefined;
    return action.op === "trashTop" ? TRASHED.value : isPlaced ? PLACED.value : undefined;
  }
  if (action.kind === "RevealAdd") {
    return action.add.every(({ to, orDispositions }) => to === "hand" && !orDispositions) ? ADDED.value : undefined;
  }
  if (action.kind === "Trash" && action.target.filter.zone !== "hand") {
    return undefined;
  }
  return moveKinds[action.kind];
}

type SourceParams = { source: Action; counted: Counted };
type TrackedSource = { source: Action; count: Partial<Scaling> };

function countSource({ source, counted }: SourceParams): TrackedSource | undefined {
  const { countSource: move } = counted;
  const key =
    move === PLAYED.value || move === SECURITY_TRASHED.value ? getTrackingKey({ source, counted }) : undefined;
  return key
    ? { source: { ...source, [key]: move } as Action, count: { countSource: move } }
    : countMove({ source, counted });
}

function getTrackingKey({
  source,
  counted,
}: SourceParams): "trackCount" | "trackPlayedCount" | "trackSecurityCount" | undefined {
  if (counted.countSource === PLAYED.value) {
    const [slot, ...others] = source.kind === "RevealAdd" ? source.add : [];
    const isPlayed = slot?.to === "play" && !slot.orDispositions && others.length === 0;
    return isPlayed && covers({ printed: counted.filter, actual: slot.filter }) ? "trackPlayedCount" : undefined;
  }
  return source.kind === "Trash" ? "trackSecurityCount" : "trackCount";
}

function countMove({ source, counted }: SourceParams): TrackedSource | undefined {
  const { filter } = counted;
  const move = getMove(source);
  const receipt = move && isScaling(counted) ? receipts[move] : undefined;
  const isCovered = covers({ printed: filter, actual: "target" in source ? source.target?.filter : undefined });
  if (receipt && (isCovered || move === SUSPENDED.value)) {
    return { source, count: { filter: { ...filter, [receipt]: true }, unit: "cards" } };
  }
  if (receipt || !move || !isCovered) {
    return undefined;
  }
  const name = "trackCount" in source && source.trackCount ? source.trackCount : move;
  return {
    source: { ...source, trackCount: name } as Action,
    count: { countSource: name },
  };
}

type CoverParams = { printed: Filter | undefined; actual: Filter | undefined };

function covers({ printed = {}, actual = {} }: CoverParams): boolean {
  return Object.entries(printed).every(
    ([key, value]) => JSON.stringify(value) === JSON.stringify(actual[key as keyof Filter]),
  );
}

type ReplaceParams = { value: unknown; count: Partial<Scaling> };

function replaceCounted({ value, count }: ReplaceParams): unknown {
  if (typeof value !== "object" || value === null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((child) => replaceCounted({ value: child, count }));
  }
  if (isCounted(value)) {
    const { filter: _filter, countSource: _source, ...others } = value;
    return { ...others, ...count };
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, replaceCounted({ value: child, count })]),
  );
}
