import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { getCardPredicates } from "#api/customCards/suggestion/getCardPredicates";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const alternatives =
  /^(?<verb>[a-z]+ing )(?<first># \{cards\}) or (?<second>(?:# )?\{cards\})(?<rest> (?:from|in) .+)$/;

export function joinCardChoices(clause: FoldedClause): FoldedClause {
  const { verb, first, second, rest } = matchFoldedClause({ clause, pattern: alternatives }) ?? {};
  const count = getPrintedCount(first);
  if (!verb || !first || !second || !rest || count === undefined || (getPrintedCount(second) ?? count) !== count) {
    return clause;
  }
  const or = [...first.filters, ...second.filters];
  return {
    text: `${verb.text}# {cards}${rest.text}`,
    values: [count, ...rest.values],
    filters: [JSON.parse(getCardPredicates({ or }).predicates) as Filter, ...rest.filters],
  };
}
