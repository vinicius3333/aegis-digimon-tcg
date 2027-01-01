import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { colorNames } from "#api/customCards/suggestion/colorNames";
import { isPermanentFilter } from "#api/customCards/suggestion/isPermanentFilter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { getEitherCards } from "#api/customCards/suggestion/printed/getEitherCards";
import { getHeldCards } from "#api/customCards/suggestion/printed/getHeldCards";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";

const color = `(?:${colorNames.join("|")})`;
const events = [
  /^(?<who>.+) would digivolve from level (?<level>#) to level (?<next>#)$/,
  /^(?<who>.+) would digivolve(?: into (?<into>.+))?$/,
  /^digivolving (?<who>(?:this digimon|.+\{cards\})) into (?<into>.+)$/,
];
const own = "(?:any of your|one of your|your)";
const subject = new RegExp(
  String.raw`^(?:(?<self>this (?:digimon|tamer)(?<hidden> with face-down digivolution cards)?|this suspended \{cards\})(?: or ${own} (?<ally>\{cards\}))?|(?:${own}|(?<rival>(?:any of your|one of your|your) opponent's|an opponent's)) (?<cards>\{cards\})(?: (?:that has|with) (?:an? )?(?<held>\{cards\}) in (?:its|their) digivolution cards)?)$`,
);
const result = new RegExp(
  String.raw`^(?:an? )?(?<multicolored>multicolored )?(?<cards>\{cards\}(?:,? or (?:an? )?\{cards\})?)(?: that is (?<colors>${color}(?: or ${color})*))?(?: from (?<zone>hand|trash))?(?:(?<other>,? or| with) (?<look>.+))?$`,
);

export function readDigivolutionEvent(clause: FoldedClause): ReplacementAction | undefined {
  for (const pattern of events) {
    const { who, into, level, next } = matchFoldedClause({ clause, pattern }) ?? {};
    const sourceFilter = who && readDigivolvingCard(who);
    const [from, to] = [getPrintedCount(level), getPrintedCount(next)];
    const evolved = to === undefined ? into && readResult(into) : { levels: [to] };
    if (sourceFilter && (evolved || !into)) {
      return {
        kind: "Replacement",
        event: "wouldDigivolve",
        sourceFilter: { ...sourceFilter, ...(from !== undefined && { levels: [from] }) },
        ...(evolved && { into: { ...evolved, controllerDefault: "mine" } }),
        actions: [],
      };
    }
  }
  return undefined;
}

function readDigivolvingCard(who: FoldedClause): Filter | undefined {
  const { self, hidden, ally, rival, cards, held } = matchFoldedClause({ clause: who, pattern: subject }) ?? {};
  if (self) {
    const [other] = ally?.filters ?? [];
    const source: Filter = {
      isSelfRef: true,
      ...(self.filters.length > 0 && { suspended: true }),
      ...(hidden && { digivolutionCards: "hasFaceDown" }),
    };
    if (!ally) {
      return source;
    }
    return other && isPermanentFilter(other) ? { controller: "mine", or: [source, other] } : undefined;
  }
  const [filter] = cards?.filters ?? [];
  const heldCards = getHeldCards(held);
  return filter && isFieldFilter(filter) && (!held || heldCards)
    ? { ...filter, ...heldCards, controller: rival ? "opponent" : "mine" }
    : undefined;
}

function readResult(into: FoldedClause): Filter | undefined {
  const { multicolored, cards, colors, zone, other, look } = matchFoldedClause({ clause: into, pattern: result }) ?? {};
  const filter = getEitherCards(cards);
  const looks = readCardLook(look);
  const isAlternative = other?.text.endsWith("or");
  if (!filter || (look && !looks) || (look && (isAlternative ? !isDescribedByLook(filter) : filter.nameOrTrait))) {
    return undefined;
  }
  return {
    ...filter,
    ...(looks && { nameOrTrait: [...(filter.nameOrTrait ?? []), ...looks] }),
    ...(multicolored && { multicolor: true }),
    ...(colors && { colors: colors.text.split(" or ").map(getColor) }),
    ...(zone && { zone: zone.text === "hand" ? ("hand" as const) : ("trash" as const) }),
  };
}

function isDescribedByLook({ kind: _kind, nameOrTrait, ...others }: Filter): boolean {
  return nameOrTrait !== undefined && Object.keys(others).length === 0;
}
