import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedKeyword } from "#api/customCards/suggestion/printed/readPrintedKeyword";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import {
  type PrintedForm,
  type PrintedGroups,
  readFirstMatch,
} from "#api/customCards/suggestion/printed/readFirstMatch";

const { names } = printedPatterns;
const holder = "(?:(?<opponent>your opponent) has|you have)";
const self = "(?:this digimon|it)";
const limit = "(?:# or (?<limit>more|fewer|less))";
const zones: Readonly<Record<string, Condition["zone"]>> = {
  hand: "hand",
  trash: "trash",
  "security stack": "security",
};

const forms: readonly PrintedForm<Condition>[] = [
  [
    /^you have (?<bound>less|fewer|more) security cards than your opponent$/,
    ({ bound }) => ({ kind: "securityCompare", op: bound?.text === "more" ? "gt" : "lt" }),
  ],
  [
    /^your opponent has (?<bound>less|fewer|more) security cards than you$/,
    ({ bound }) => ({ kind: "securityCompare", op: bound?.text === "more" ? "lt" : "gt" }),
  ],
  [
    /^(?:you have (?<own>less|fewer|more) (?<cards>\{cards\}) than your opponent|your opponent has (?<rival>less|fewer|more) (?<others>\{cards\}) than you)$/,
    ({ own, rival, cards, others }) => {
      const [filter] = (cards ?? others)?.filters ?? [];
      const isBehind = own ? own.text !== "more" : rival?.text === "more";
      return filter && isFieldFilter(filter)
        ? {
            kind: "boardCountCompare",
            left: isBehind ? "mine" : "opponent",
            op: "lt",
            right: isBehind ? "opponent" : "mine",
            filter,
          }
        : undefined;
    },
  ],
  [/^(?:(?:this digimon|it) was )?played by (?:an effect|effects)$/, () => ({ kind: "triggerEnteredByEffect" })],
  [
    new RegExp(`^${self} has (?<keyword><[^<>]+>)$`),
    ({ keyword }) => {
      const known = keyword && readPrintedKeyword(keyword);
      return known && known.amount === undefined ? { kind: "selfHasKeyword", keyword: known.keyword } : undefined;
    },
  ],
  [
    /^you have (?<first>(?:a )?\{cards\}) and (?<second>(?:a )?\{cards\})$/,
    ({ first, second }) => {
      const conditions = [first, second].map((cards) => readBoard({ groups: { cards }, isPresent: true }));
      const known = conditions.filter((condition) => condition !== undefined);
      return known.length === conditions.length ? { kind: "allOf", conditions: known } : undefined;
    },
  ],
  [new RegExp(`^${holder} (?<cards>(?:a )?\\{cards\\})$`), (groups) => readBoard({ groups, isPresent: true })],
  [
    /^(?:(?<opponent>your opponent) doesn't have|you don't have) (?<cards>(?:any |a )?\{cards\})$/,
    (groups) => readBoard({ groups, isPresent: false }),
  ],
  [
    new RegExp(
      `^(?:${holder}|there are) no (?:(?<security>security) cards|cards (?:in (?:your|their) (?<zone>hand|security stack)|from (?<loose>hand|trash)))$`,
    ),
    ({ opponent, security, zone, loose }) => {
      const known = zones[security ? "security stack" : ((zone ?? loose)?.text ?? "")];
      return known && { kind: "zoneCount", seat: opponent ? "opponent" : "mine", zone: known, op: "lte", value: 0 };
    },
  ],
  [
    new RegExp(`^${self} has (?<cards>\\{cards\\}) in its digivolution cards$`),
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && { kind: "selfDigivolutionStackMatchesFilter", filter };
    },
  ],
  [new RegExp(`^${holder} no (?<cards>\\{cards\\})$`), (groups) => readBoard({ groups, isPresent: false })],
  [
    new RegExp(`^${holder} (?<count>${limit} \\{cards\\})$`),
    ({ opponent, count, limit: bound }) => {
      const value = getPrintedCount(count);
      const [filter] = count?.filters ?? [];
      if (value === undefined || !filter || !isFieldFilter(filter)) {
        return undefined;
      }
      const seat = opponent ? "opponent" : "mine";
      return bound?.text === "more"
        ? { kind: opponent ? "opponentHas" : "youHave", filter: { ...filter, controller: seat }, count: value }
        : { kind: "permanentCount", seat, op: "lte", value, filter };
    },
  ],
  [
    new RegExp(`^${holder} ${limit} cards? (?:in (?:your|their) (?<zone>hand)|from (?<loose>hand|trash))$`),
    ({ opponent, limit: bound, zone, loose, all }) =>
      readZone({ count: all, seat: opponent, bound, zone: (zone ?? loose)?.text }),
  ],
  [
    new RegExp(`^${holder} ${limit} (?:(?<security>security) cards?|cards? in (?:your|their) security stack)$`),
    ({ opponent, limit: bound, all }) => readZone({ count: all, seat: opponent, bound, zone: "security stack" }),
  ],
  [
    new RegExp(`^there are ${limit} cards from (?<zone>hand|trash)$`),
    ({ limit: bound, zone, all }) => readZone({ count: all, bound, zone: zone?.text }),
  ],
  [
    new RegExp(`^${holder} ${limit} memory$`),
    ({ opponent, limit: bound, all }) => {
      const value = getPrintedCount(all);
      return value === undefined
        ? undefined
        : {
            kind: bound?.text === "more" ? "memoryAtLeast" : "memoryAtMost",
            value,
            controller: opponent ? "opponent" : "mine",
          };
    },
  ],
  [/^it(?:'s| is) your turn$/, () => ({ kind: "isYourTurn" })],
  [/^it(?:'s| is) your opponent's turn$/, () => ({ kind: "isOpponentsTurn" })],
  [
    new RegExp(`^${self} is (?<state>suspended|unsuspended)$`),
    ({ state }) => ({ kind: state?.text === "suspended" ? "selfIsSuspended" : "selfUnsuspended" }),
  ],
  [
    new RegExp(`^${self} has # or more digivolution cards$`),
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "selfDigivolutionCountAtLeast", value };
    },
  ],
  [new RegExp(`^${self} has no digivolution cards$`), () => ({ kind: "selfHasNoDigivolutionCards" })],
  [
    new RegExp(`^${self} has # dp or more$`),
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "selfDpAtLeast", value };
    },
  ],
  [
    new RegExp(`^${self} is level # or higher$`),
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "selfLevelAtLeast", value };
    },
  ],
  [
    new RegExp(`^${self} has (?:the |an? )?(?<names>${names}) trait$`),
    ({ names: tokens }) => ({ kind: "selfHasTrait", filter: { nameOrTrait: [getNames({ tokens, match: "trait" })] } }),
  ],
  [
    new RegExp(`^${self} has (?<names>${names}) in its (?<place>name|text|traits?)$`),
    ({ names: tokens, place }) => {
      if (place?.text === "name") {
        return { kind: "selfHasNameContaining", names: getNames({ tokens, match: "name" }).tokens };
      }
      return place?.text === "text"
        ? { kind: "selfTopHasText", filter: { nameOrTrait: [getNames({ tokens, match: "text" })] } }
        : { kind: "selfHasTrait", filter: { nameOrTrait: [getNames({ tokens, match: "trait" })] } };
    },
  ],
  [
    new RegExp(`^${self} is (?<cards>\\{cards\\})$`),
    ({ cards }) => {
      const reference = cards?.filters[0]?.nameOrTrait?.[0];
      return reference?.match === "nameExact" && Object.keys(cards?.filters[0] ?? {}).length === 1
        ? { kind: "selfHasName", names: reference.tokens }
        : undefined;
    },
  ],
  [
    /^(?:a )?(?<cards>\{cards\}) (?:is|are) in (?:this digimon's|its) digivolution cards$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && { kind: "selfDigivolutionStackMatchesFilter", filter };
    },
  ],
];

export function readPrintedCondition(clause: FoldedClause): Condition | undefined {
  return readFirstMatch({ clause, forms }) ?? joinConditions(clause);
}

function joinConditions(clause: FoldedClause): Condition | undefined {
  for (const [joiner, kind] of [
    ["and", "allOf"],
    ["or", "anyOf"],
  ] as const) {
    const joined = matchFoldedClause({
      clause,
      pattern: new RegExp(`^(?<first>.+?) ${joiner} (?:if |while )?(?<second>(?:you|your|this|it|there) .+)$`),
    });
    const first = joined?.first && readFirstMatch({ clause: joined.first, forms });
    const second = first && joined?.second && readPrintedCondition(joined.second);
    if (first && second) {
      return { kind, conditions: [first, second] };
    }
  }
  return undefined;
}

type BoardParams = { groups: PrintedGroups; isPresent: boolean };

function readBoard({ groups: { opponent, cards }, isPresent }: BoardParams): Condition | undefined {
  const [filter] = cards?.filters ?? [];
  if (!filter || !isFieldFilter(filter)) {
    return undefined;
  }
  const owned: Filter = { ...filter, controller: opponent ? "opponent" : "mine" };
  if (opponent) {
    return { kind: isPresent ? "opponentHas" : "opponentHasNone", filter: owned };
  }
  return { kind: isPresent ? "youHave" : "youHaveNone", filter: owned };
}

type ZoneParams = {
  count: FoldedClause | undefined;
  bound: FoldedClause | undefined;
  zone: string | undefined;
  seat?: FoldedClause;
};

function readZone({ count, bound, zone, seat }: ZoneParams): Condition | undefined {
  const [value] = count?.values ?? [];
  const known = zone && zones[zone];
  return typeof value === "number" && known
    ? {
        kind: "zoneCount",
        seat: seat ? "opponent" : "mine",
        zone: known,
        op: bound?.text === "more" ? "gte" : "lte",
        value,
      }
    : undefined;
}

type NamesParams = { tokens: FoldedClause | undefined; match: "name" | "text" | "trait" };

function getNames({ tokens, match }: NamesParams) {
  return { tokens: (tokens?.values ?? []).map(String), match };
}
