import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedGroups } from "#api/customCards/suggestion/printed/readFirstMatch";

export type PrintedHost = { underFilter: Filter; position: "top" | "bottom" | "choice"; faceDown: boolean };

const lacking = String.raw`(?: (?:without|with no) (?<lacked>\{cards\}) in its digivolution cards)?`;
const chosen = String.raw`(?:(?:(?:#|any|one) of )?your|(?<only>the)) (?<cards>\{cards\})(?<breeding> in (?:the|your) breeding area)?(?<field> on the field)?${lacking}`;
const place = String.raw`(?<end>top or bottom|top|bottom)`;
const either = String.raw`(?<either> that's (?:(?<level>level #)|(?<color>red|blue|yellow|green|black|purple|white)) or has (?:the )?(?<trait>\[\*\]) (?:trait|in its traits))?`;
const hosts: readonly RegExp[] = [
  new RegExp(`^(?<face>face down )?as this (?<self>digimon|tamer)'s ${place} digivolution cards?$`),
  new RegExp(
    `^(?<face>face down )?under this (?<self>digimon|tamer)(?: as its ${place} digivolution cards?)?(?<after> face down)?$`,
  ),
  new RegExp(`^(?<face>face down )?as ${chosen}(?:'s| ?') ${place} digivolution cards?$`),
  new RegExp(`^(?<face>face down )?as the ${place} digivolution cards? of ${chosen}${either}$`),
  new RegExp(`^(?<face>face down )?as the ${place} digivolution cards? of this (?<self>digimon|tamer)${lacking}$`),
  new RegExp(`^(?<face>face down )?at the ${place} of (?:this (?<self>digimon|tamer)'s|its) digivolution cards$`),
  /^(?<face>face down )?(?:in|into) this (?<self>digimon|tamer)'s digivolution cards$/,
  new RegExp(
    `^(?<face>face down )?under ${chosen}${either}(?: as (?:its|their) ${place} digivolution cards?)?(?<after> face down)?$`,
  ),
];
const shared =
  /^(?:under this (?:digimon|tamer)|as this digimon's bottom digivolution card) or (?:under )?(?:(?:#|any) of )?your (?<cards>\{cards\})$/;
const field: Filter[] = [{ zone: "battleArea" }, { zone: "breeding" }];

export function readPrintedHost(clause: FoldedClause | undefined): PrintedHost | undefined {
  for (const pattern of clause ? hosts : []) {
    const printed = clause && matchFoldedClause({ clause, pattern });
    if (!printed) {
      continue;
    }
    const { self, cards, breeding, field: anywhere, either: alternative, end, face, after } = printed;
    const [filter] = cards?.filters ?? [];
    const ownValues = clause.values.slice(0, clause.values.length - (alternative?.values.length ?? 0));
    const isSingle = ownValues.every((value) => value === 1);
    const or = readAlternative(printed) ?? (anywhere && field);
    const lack = printed.lacked && readLack(printed.lacked);
    if (
      !isSingle ||
      (or && filter?.or) ||
      (!self && (!filter || !isFieldFilter(filter))) ||
      (printed.only && !breeding) ||
      (printed.lacked && !lack)
    ) {
      return undefined;
    }
    return {
      underFilter: self
        ? { isSelfRef: true, ...lack }
        : { ...filter, ...(or && { or }), ...lack, controller: "mine", ...(breeding && { zone: "breeding" as const }) },
      position: getPosition(end?.text),
      faceDown: (face ?? after) !== undefined,
    };
  }
  return clause && readSharedHost(clause);
}

function getPosition(printed: string | undefined): PrintedHost["position"] {
  if (printed === "top or bottom") {
    return "choice";
  }
  return printed === "top" ? "top" : "bottom";
}

function readAlternative({ level, color, trait }: PrintedGroups): Filter[] | undefined {
  const name =
    color && (`${color.text.charAt(0).toUpperCase()}${color.text.slice(1)}` as NonNullable<Filter["colors"]>[number]);
  return (
    trait && [
      name ? { colors: [name] } : { levels: [Number(level?.values[0])] },
      { nameOrTrait: [{ tokens: trait.values.map(String), match: "trait" }] },
    ]
  );
}

function readSharedHost(clause: FoldedClause): PrintedHost | undefined {
  const [filter] = matchFoldedClause({ clause, pattern: shared })?.cards?.filters ?? [];
  return filter && isFieldFilter(filter) && clause.values.every((value) => value === 1)
    ? {
        underFilter: { controller: "mine", or: [{ isSelfRef: true }, filter] },
        position: "bottom",
        faceDown: false,
      }
    : undefined;
}

function readLack({ filters: [lacked] }: FoldedClause): Filter | undefined {
  const { nameOrTrait, kind, ...others } = lacked ?? {};
  if (Object.keys(others).length > 0 || (nameOrTrait === undefined) === (kind === undefined)) {
    return undefined;
  }
  const names = nameOrTrait?.flatMap(({ tokens, match }) =>
    match === "traitContains" ? [] : [{ tokens, match, negate: true }],
  );
  if (names && names.length < (nameOrTrait?.length ?? 0)) {
    return undefined;
  }
  return names ? { digivolutionStackNameOrTrait: names } : { digivolutionStackKindExclude: kind };
}
