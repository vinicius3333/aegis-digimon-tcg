import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Params = { clause: FoldedClause | undefined; place: Filter };

const loose =
  /^(?<upTo>up to )?(?<count>#) (?<different>differently named )?(?:cards?|\{cards\}(?:,? or (?<otherCount># )?\{cards\})?)(?<differing> with different names)?$/;

export function readLooseCards({ clause, place }: Params): Target | undefined {
  const printed = clause && matchFoldedClause({ clause, pattern: loose });
  const count = getPrintedCount(printed?.count);
  const isOneOfEither = !printed?.otherCount || (count === 1 && getPrintedCount(printed.otherCount) === 1);
  if (!clause || count === undefined || !isOneOfEither) {
    return undefined;
  }
  return {
    filter: { ...joinFilters(clause.filters), ...place },
    count,
    ...(printed?.upTo && { upTo: true, minimum: 1 }),
    ...((printed?.different ?? printed?.differing) && { distinctNames: true }),
  };
}

function joinFilters(filters: readonly Filter[]): Filter {
  if (filters.length < 2) {
    return { ...filters[0] };
  }
  return filters.every((filter) => Object.keys(filter).join() === "nameOrTrait")
    ? { nameOrTrait: filters.flatMap(({ nameOrTrait }) => nameOrTrait ?? []) }
    : { or: [...filters] };
}
