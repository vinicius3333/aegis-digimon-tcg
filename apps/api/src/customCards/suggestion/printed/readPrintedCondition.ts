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
const bound = "(?:less|fewer|more)";
const leastFacts: Readonly<Record<string, "selfDigivolutionCountAtLeast" | "selfDpAtLeast" | "selfLevelAtLeast">> = {
  "has # or more digivolution cards": "selfDigivolutionCountAtLeast",
  "has # dp or more": "selfDpAtLeast",
  "is level # or higher": "selfLevelAtLeast",
};
const zones: Readonly<Record<string, Condition["zone"]>> = {
  hand: "hand",
  trash: "trash",
  "security stack": "security",
};

const forms: readonly PrintedForm<Condition>[] = [
  [
    new RegExp(
      `^(?:you have (?<own>${bound}) (?<cards>\\{cards\\}|security cards) than your opponent|your opponent has (?<rival>${bound}) (?<others>\\{cards\\}|security cards) than you)$`,
    ),
    ({ own, rival, cards, others }) => {
      const compared = cards ?? others;
      const [filter] = compared?.filters ?? [];
      const isBehind = own ? own.text !== "more" : rival?.text === "more";
      if (compared?.text === "security cards") {
        return { kind: "securityCompare", op: isBehind ? "lt" : "gt" };
      }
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
      `^(?:${holder}|(?<unowned>there are)) (?:(?<none>no)|${limit}) (?:(?<security>security) cards?|cards? (?:in (?:your|(?<theirs>their)) (?<zone>hand|security stack)|from (?<loose>hand|trash)))$`,
    ),
    ({ opponent, unowned, none, limit: least, security, theirs, zone, loose, all }) => {
      const value = none ? 0 : all?.values[0];
      const known = zones[security ? "security stack" : ((zone ?? loose)?.text ?? "")];
      return known && typeof value === "number" && !(unowned && security)
        ? {
            kind: "zoneCount",
            seat: opponent || theirs ? "opponent" : "mine",
            zone: known,
            op: least?.text === "more" ? "gte" : "lte",
            value,
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^(?:${self} has (?<cards>\\{cards\\}) in its digivolution cards|(?:a )?(?<held>\\{cards\\}) (?:is|are) in (?:this digimon's|its) digivolution cards)$`,
    ),
    ({ cards, held }) => {
      const [filter] = (cards ?? held)?.filters ?? [];
      return filter && { kind: "selfDigivolutionStackMatchesFilter", filter };
    },
  ],
  [new RegExp(`^${holder} no (?<cards>\\{cards\\})$`), (groups) => readBoard({ groups, isPresent: false })],
  [
    new RegExp(`^${holder} (?<count>${limit} \\{cards\\})$`),
    ({ opponent, count, limit: least }) => {
      const value = getPrintedCount(count);
      const [filter] = count?.filters ?? [];
      if (value === undefined || !filter || !isFieldFilter(filter)) {
        return undefined;
      }
      const seat = opponent ? "opponent" : "mine";
      return least?.text === "more"
        ? { kind: opponent ? "opponentHas" : "youHave", filter: { ...filter, controller: seat }, count: value }
        : { kind: "permanentCount", seat, op: "lte", value, filter };
    },
  ],
  [
    new RegExp(`^${holder} ${limit} memory$`),
    ({ opponent, limit: least, all }) => {
      const value = getPrintedCount(all);
      return value === undefined
        ? undefined
        : {
            kind: least?.text === "more" ? "memoryAtLeast" : "memoryAtMost",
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
    new RegExp(`^${self} (?<fact>${Object.keys(leastFacts).join("|")})$`),
    ({ fact }) => {
      const kind = leastFacts[fact?.text ?? ""];
      const value = getPrintedCount(fact);
      return kind && value !== undefined ? { kind, value } : undefined;
    },
  ],
  [new RegExp(`^${self} has no digivolution cards$`), () => ({ kind: "selfHasNoDigivolutionCards" })],
  [
    new RegExp(`^${self} has (?:the |an? )?(?<names>${names}) (?:trait|in its (?<place>name|text|traits?))$`),
    ({ names: printed, place }) => {
      const tokens = (printed?.values ?? []).map(String);
      if (place?.text === "name") {
        return { kind: "selfHasNameContaining", names: tokens };
      }
      return place?.text === "text"
        ? { kind: "selfTopHasText", filter: { nameOrTrait: [{ tokens, match: "text" }] } }
        : { kind: "selfHasTrait", filter: { nameOrTrait: [{ tokens, match: "trait" }] } };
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
    const isMixed = [first, second].some((side) => side && side.kind !== kind && /^(?:all|any)Of$/.test(side.kind));
    if (first && second) {
      return isMixed ? undefined : { kind, conditions: [first, second] };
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
