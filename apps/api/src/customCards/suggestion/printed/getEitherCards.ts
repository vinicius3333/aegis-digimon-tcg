import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

export function getEitherCards(cards: FoldedClause | undefined): Filter | undefined {
  const [first, ...others] = cards?.filters ?? [];
  if (!first || others.length === 0) {
    return first;
  }
  const { excludeSelf, ...described } = first;
  return others.some((filter) => filter.excludeSelf)
    ? undefined
    : { ...(excludeSelf && { excludeSelf }), or: [described, ...others] };
}
