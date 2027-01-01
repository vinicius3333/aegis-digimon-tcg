import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type References = NonNullable<Filter["nameOrTrait"]>;

const described = /^this digimon with (?<look>.+)$/;
const traited = new RegExp(`^this (?<names>${printedPatterns.names}) (?<link>trait|or) (?<cards>\\{cards\\})$`);
const partialTrait = " in one of its traits";

export function readPaidSelf(clause: FoldedClause): Target | undefined {
  if (/^this (?:digimon|tamer)$/.test(clause.text)) {
    return selfTarget;
  }
  const nameOrTrait = readDescription(clause) ?? readTraits(clause);
  return nameOrTrait && { ...selfTarget, filter: { ...selfTarget.filter, nameOrTrait } };
}

function readDescription(clause: FoldedClause): References | undefined {
  const { look } = matchFoldedClause({ clause, pattern: described }) ?? {};
  const isPartial = look?.text.endsWith(partialTrait);
  const references = readCardLook(look && { ...look, text: look.text.replace(partialTrait, " in its traits") });
  return isPartial ? references?.map((reference) => ({ ...reference, match: "traitContains" })) : references;
}

function readTraits(clause: FoldedClause): References | undefined {
  const { names, link, cards } = matchFoldedClause({ clause, pattern: traited }) ?? {};
  const { kind, nameOrTrait = [], ...others } = cards?.filters[0] ?? {};
  const [shared, ...looks] = nameOrTrait;
  const isListed = link?.text === "or";
  return names &&
    kind?.join() === "Digimon" &&
    Object.keys(others).length + looks.length === 0 &&
    isListed === (shared?.match === "trait")
    ? [{ tokens: [...names.values.map(String), ...(shared?.tokens ?? [])], match: "trait" }]
    : undefined;
}
