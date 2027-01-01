import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getHeldCards } from "#api/customCards/suggestion/printed/getHeldCards";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { clause: FoldedClause | undefined; subject?: Target };

const counted =
  /^(?:(?<upTo>up to )?#|(?<all>all))?(?: of)? ?(?<owner>your opponent's |their |your )?(?<other>other )?\{cards\}(?<either> (?:and\/)?or \{cards\})?(?: with(?<lacking>out| no)? (?:an? )?(?<held>\{cards\}) in (?:its|their) digivolution cards)?$/;
const tokens =
  /^(?:(?<upTo>up to )?#|all) of (?<owner>your opponent's |your )(?<other>other )?tokens?(?: (?:and|or) (?<cards>\{cards\}))?$/;

export function readPrintedTarget({ clause, subject }: Params): Target | undefined {
  if (!clause) {
    return undefined;
  }
  if (/^this (?:digimon|tamer)$/.test(clause.text)) {
    return selfTarget;
  }
  if (clause.text === "this digimon with face-down digivolution cards") {
    return { ...selfTarget, filter: { ...selfTarget.filter, digivolutionCards: "hasFaceDown" } };
  }
  if (/^(?:it|that digimon|that tamer)$/.test(clause.text)) {
    const isKnown = subject?.count === 1 || subject?.filter.boundRef !== undefined;
    return isKnown && !(subject.isSelf && clause.text !== "it") ? subject : undefined;
  }
  if (/^(?:they|those digimon)$/.test(clause.text) && subject?.count !== 1) {
    return subject;
  }
  if (/^(?:they|(?:(?:#|any|one) of )?those digimon|# of the played \{cards\})$/.test(clause.text)) {
    const isTrigger = subject?.sourceRef === "triggerSubject" && (clause.values[0] ?? 1) === 1;
    return isTrigger &&
      clause.filters.every(({ kind, ...others }) => kind?.join() === "Digimon" && Object.keys(others).length === 0)
      ? subject
      : undefined;
  }
  const printed = counted.exec(clause.text)?.groups;
  if (!printed) {
    return readTokens(clause);
  }
  const holding = printed.held ? readHolding({ held: clause.filters.at(-1), isLacking: !!printed.lacking }) : {};
  const filters = printed.held ? clause.filters.slice(0, -1) : clause.filters;
  const described = holding && addToLast({ filters, holding });
  const filter = printed.either ? joinFieldFilters(described ?? []) : described?.[0];
  if (!filter || !isFieldFilter(filter)) {
    return undefined;
  }
  const { upTo, all, owner, other } = printed;
  const count = clause.text.startsWith("#") || upTo ? getPrintedCount(clause) : "all";
  if (count === undefined || (count === "all" && !owner && !all) || (other && owner !== "your ")) {
    return undefined;
  }
  return {
    filter: { ...filter, controller: getPrintedOwner(owner), ...(other && { excludeSelf: true }) },
    count,
    ...(upTo && { upTo: true }),
  };
}

function readTokens(clause: FoldedClause): Target | undefined {
  const printed = matchFoldedClause({ clause, pattern: tokens });
  const cards = printed?.cards?.filters[0];
  const count = clause.text.startsWith("all ") ? "all" : getPrintedCount(clause);
  if (!printed || count === undefined || (printed.cards && !(cards && isFieldFilter(cards)))) {
    return undefined;
  }
  const { owner, other, upTo } = printed;
  return {
    filter: {
      ...(cards ? { or: [{ isToken: true }, cards] } : { isToken: true }),
      controller: getPrintedOwner(owner?.text),
      ...(other && { excludeSelf: true }),
    },
    count,
    ...(upTo && { upTo: true }),
  };
}

type HoldingParams = { held: Filter | undefined; isLacking: boolean };

function readHolding({ held, isLacking }: HoldingParams): Filter | undefined {
  const cards = getHeldCards({ text: "{cards}", values: [], filters: held ? [held] : [] });
  const names = cards?.digivolutionStackNameOrTrait;
  if (!isLacking) {
    return cards;
  }
  return names
    ? { digivolutionStackNameOrTrait: names.map((name) => ({ ...name, negate: true })) }
    : cards && { digivolutionStackKindExclude: cards.digivolutionStackKind };
}

function addToLast({ filters, holding }: { filters: readonly Filter[]; holding: Filter }): Filter[] {
  return filters.map((filter, position) => (position === filters.length - 1 ? { ...filter, ...holding } : filter));
}

function joinFieldFilters(filters: readonly Filter[]): Filter {
  return filters.every((filter) => Object.keys(filter).join() === "kind")
    ? { kind: filters.flatMap(({ kind }) => kind ?? []) }
    : { or: [...filters] };
}
