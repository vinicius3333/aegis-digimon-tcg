import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { groupBy } from "#api/customCards/suggestion/groupBy";

type CardPredicates = { predicates: string; others: Filter };
type NameReferences = NonNullable<Filter["nameOrTrait"]>;

const predicateKeys: ReadonlySet<string> = new Set([
  "kind",
  "colors",
  "level",
  "levels",
  "levelComparison",
  "dp",
  "playCostLte",
  "playCostGte",
  "playCostOneOf",
  "nameOrTrait",
  "suspended",
  "excludeSelf",
  "digivolutionCards",
  "hasDigiXrosRequirements",
  "hasInheritedEffects",
  "superlative",
  "keywords",
  "excludeColors",
  "excludeKeywords",
  "excludeNameOrTrait",
  "excludeNames",
  "colorCount",
  "colorCountMin",
  "digivolutionCardsAtLeast",
  "digivolutionCardsAtMost",
  "digivolutionStackNameOrTrait",
  "stackHasSameLevelCards",
  "isSameName",
  "colorMatchesAnyDigivolutionCard",
  "sameNameAsSelection",
  "sameOrientationAsSource",
  "sharesColorWithControllersFieldDigimon",
  "digivolutionCardsCompareToSource",
  "dpLessOrEqualToSuspendedDigimon",
  "playCostLteScaling",
  "relativeTo",
  "or",
  "and",
] satisfies (keyof Filter)[]);

export function getCardPredicates(filter: Filter): CardPredicates {
  const entries = Object.entries(getPrintedForm(filter));
  const own = Object.fromEntries(entries.filter(([key]) => predicateKeys.has(key))) as Filter;
  const { or = [{}], ...shared } = own;
  const alternatives = mergeNames(
    mergeKinds(or.map((alternative) => sortPredicates({ ...shared, ...getPrintedForm(alternative) }))),
  ).map(excludePartialNames);
  const predicates = alternatives.length === 1 ? (alternatives[0] ?? {}) : { or: alternatives };
  return {
    predicates: JSON.stringify(predicates),
    others: Object.fromEntries(entries.filter(([key]) => !predicateKeys.has(key))),
  };
}

function mergeKinds(alternatives: readonly Filter[]): Filter[] {
  const groups = groupBy(alternatives, ({ kind, ...others }) => JSON.stringify([kind === undefined, others]));
  return groups.map((group) =>
    sortPredicates({
      ...group[0],
      ...(group[0]?.kind !== undefined && { kind: [...new Set(group.flatMap(({ kind }) => kind ?? []))] }),
    }),
  );
}

function mergeNames(alternatives: readonly Filter[]): Filter[] {
  const groups = groupBy(alternatives, ({ nameOrTrait, ...others }) =>
    JSON.stringify([nameOrTrait === undefined, others]),
  );
  return groups.map((group) => {
    const names = group.flatMap(({ nameOrTrait }) => nameOrTrait ?? []);
    return sortPredicates({ ...group[0], ...(names.length > 0 && { nameOrTrait: groupNames(names) }) });
  });
}

function getPrintedForm({
  traits,
  traitContains,
  unsuspended,
  excludeNames,
  multicolor,
  singleColor,
  colorCount = singleColor ? 1 : undefined,
  colorCountMin = multicolor && colorCount === undefined ? 2 : undefined,
  ...filter
}: Filter): Filter {
  const nameOrTrait: NameReferences = [
    ...(filter.nameOrTrait ?? []),
    ...(traits === undefined ? [] : [{ tokens: traits, match: "trait" as const }]),
    ...(traitContains === undefined ? [] : [{ tokens: traitContains, match: "traitContains" as const }]),
  ];
  const excluded: NameReferences = [
    ...(filter.excludeNameOrTrait ?? []),
    ...(excludeNames === undefined ? [] : [{ tokens: excludeNames, match: "nameExact" as const }]),
  ];
  return {
    ...filter,
    ...(excluded.length > 0 && { excludeNameOrTrait: groupNames(excluded) }),
    ...(colorCount !== undefined && { colorCount }),
    ...(colorCountMin !== undefined && { colorCountMin }),
    ...(unsuspended === true && { suspended: false }),
    ...(filter.levelComparison?.op === "eq" &&
      Object.keys(filter.levelComparison).length === 2 && {
        levels: [Number(filter.levelComparison.value)],
        levelComparison: undefined,
      }),
    ...(nameOrTrait.length > 0 && { nameOrTrait: groupNames(nameOrTrait) }),
  };
}

function excludePartialNames({ excludeNameOrTrait = [], ...filter }: Filter): Filter {
  const partial = excludeNameOrTrait.filter(({ match }) => match === "name");
  const others = excludeNameOrTrait.filter((reference) => !partial.includes(reference));
  return sortPredicates({
    ...filter,
    ...(partial.length > 0 && { excludeNames: partial.flatMap(({ tokens }) => tokens) }),
    ...(others.length > 0 && { excludeNameOrTrait: others }),
  });
}

function groupNames(references: NameReferences): NameReferences {
  const groups = groupBy(references, ({ match, negate = false }) => `${match}:${negate}`);
  return groups.flatMap(([first, ...others]) => {
    if (first === undefined) {
      return [];
    }
    const { orPrevious: _, tokens, match, ...reference } = first;
    return [{ match, ...reference, tokens: [tokens, ...others.map((other) => other.tokens)].flat() }];
  });
}

function sortPredicates(filter: Filter): Filter {
  const sorted = Object.entries(filter)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => [key, key === "kind" || key === "colors" ? [...(value as string[])].sort() : value] as const)
    .sort(([first], [second]) => (first < second ? -1 : 1));
  return Object.fromEntries(sorted);
}
