import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";

export function getHeldCards(cards: FoldedClause | undefined): Filter | undefined {
  const [filter] = cards?.filters ?? [];
  if (JSON.stringify(filter) === '{"kind":["Tamer"]}') {
    return { digivolutionStackKind: ["Tamer"] };
  }
  return filter && isNameOnlyFilter(filter)
    ? {
        digivolutionStackNameOrTrait: (filter.nameOrTrait ?? []).map(({ tokens }) => ({ tokens, match: "nameExact" })),
      }
    : undefined;
}
