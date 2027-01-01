import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";

type Reference = NonNullable<Filter["nameOrTrait"]>[number];

const { names } = printedPatterns;
const placed = String.raw`(?:trait|in (?:its|their) (?:names?|texts?|traits?|types?|form or type|forms?)|in (?:one|any) of (?:its|their) traits)`;
const separator = "(?:,(?:or )?|,? ?or | ?/ ?)";
const look = new RegExp(`^(?:the |an? )?(?<names>${names}) (?<place>${placed})(?:${separator}(?<rest>.+))?$`);

export function readCardLook(clause: FoldedClause | undefined): Reference[] | undefined {
  const printed = clause && matchFoldedClause({ clause, pattern: look });
  if (!printed?.names || !printed.place) {
    return undefined;
  }
  const place = printed.place.text.replace(/^in (?:its|their) /, "");
  const match = place.endsWith(" traits") ? "traitContains" : place.startsWith("name") ? "name" : "trait";
  const reference: Reference = {
    tokens: printed.names.values.map(String),
    match: place.startsWith("text") ? "text" : match,
  };
  if (!printed.rest) {
    return [reference];
  }
  const others = readCardLook(printed.rest);
  return others && [reference, ...others];
}
