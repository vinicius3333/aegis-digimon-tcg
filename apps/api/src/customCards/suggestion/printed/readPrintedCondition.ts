import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { readBoardCondition } from "#api/customCards/suggestion/printed/readBoardCondition";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";
import { readCountCondition } from "#api/customCards/suggestion/printed/readCountCondition";
import { readMovedCondition } from "#api/customCards/suggestion/printed/readMovedCondition";
import { readEventCondition } from "#api/customCards/suggestion/printed/readEventCondition";
import { readStackCondition } from "#api/customCards/suggestion/printed/readStackCondition";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { getHeldCards } from "#api/customCards/suggestion/printed/getHeldCards";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedKeyword } from "#api/customCards/suggestion/printed/readPrintedKeyword";
import {
  type PrintedForm,
  type PrintedGroups,
  readFirstMatch,
} from "#api/customCards/suggestion/printed/readFirstMatch";
import { readSelfLook } from "#api/customCards/suggestion/printed/readSelfLook";

const holder = "(?:(?<opponent>your opponent has|they have)|you have)";
const self = "(?:this digimon|it)";
const ownStack = "(?:in (?:this digimon's|its) digivolution cards|under (?:this (?:digimon|tamer)|it))";
const colors = "(?:red|blue|yellow|green|black|purple|white)";
const limit = "(?:# or (?<limit>more|fewer|less))";
const bound = "(?:less|fewer|more)";
type LeastFact = "selfDigivolutionCountAtLeast" | "selfDpAtLeast" | "selfLevelAtLeast" | "selfLevelIs";
const leastFacts: Readonly<Record<string, LeastFact>> = {
  "is level #": "selfLevelIs",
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
    new RegExp(`^all (?:of )?the revealed cards are (?:(?<color>${colors})(?: cards)?|(?<cards>\\{cards\\}))$`),
    ({ color, cards }) => {
      const filter = color ? { colors: [getColor(color.text)] } : cards?.filters[0];
      return filter && { kind: "triggerAllRevealedMatchFilter", filter };
    },
  ],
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
  [new RegExp(`^${holder} (?<cards>(?:a )?\\{cards\\})$`), (groups) => readBoard({ groups, isPresent: true })],
  [
    new RegExp(`^${holder} (?:a )?(?<cards>\\{cards\\}) or with (?<held>\\{cards\\}) in its digivolution cards$`),
    ({ held, ...groups }) => {
      const cards = getHeldCards(held);
      const [filter] = groups.cards?.filters ?? [];
      const named = readBoard({ groups, isPresent: true });
      const holding = filter?.kind && cards && { ...groups.cards, filters: [{ kind: filter.kind, ...cards }] };
      const other = holding && readBoard({ groups: { ...groups, cards: holding as FoldedClause }, isPresent: true });
      return named && other && { kind: "anyOf", conditions: [named, other] };
    },
  ],
  [
    new RegExp(
      `^${holder} (?:a )?(?<cards>\\{cards\\}) or under such (?:a )?\\{cards\\} lies one with (?<count>#) or more colors$`,
    ),
    ({ count, ...groups }) => {
      const colorCountMin = getPrintedCount(count);
      const [filter] = groups.cards?.filters ?? [];
      const colorful = groups.opponent ? undefined : readBoard({ groups, isPresent: true });
      const isPlain = JSON.stringify({ ...filter, colorCountMin: undefined }) === '{"kind":["Digimon"]}';
      return colorful && isPlain && colorCountMin !== undefined
        ? {
            kind: "anyOf",
            conditions: [
              colorful,
              {
                kind: "youHave",
                filter: { zone: "digivolutionCards", colorCountMin, hostFilter: { kind: ["Digimon"] } },
              },
            ],
          }
        : undefined;
    },
  ],
  [/^dna digivolving$/, () => ({ kind: "isDnaDigivolving" })],
  [/^you didn't$/, () => ({ kind: "ifThisEffectDidNotAct" })],
  [
    /^(?:this digimon's stack has # or more same-level cards|this digimon has # or more same-level cards in its stack)$/,
    ({ all }) => {
      const count = getPrintedCount(all);
      return count === undefined ? undefined : { kind: "stackHasSameLevelCards", count };
    },
  ],
  [
    /^digixrosing(?: with (?<least># (?:or more )?)cards)?$/,
    ({ least }) => ({ kind: "digiXrosCount", minimum: getPrintedCount(least) ?? 1 }),
  ],
  [
    /^(?:this digimon was )?played from (?:its |your )?(?<zone>digivolution cards|hand|trash)$/,
    ({ zone }) => ({
      kind: "playedFromZone",
      zone: zone?.text === "hand" || zone?.text === "trash" ? zone.text : "digivolutionCards",
    }),
  ],
  [
    /^(?:(?:(?:this (?:digimon|card) )?is )?digivolving|this (?:digimon |card )?digivolved) from trash$/,
    () => ({ kind: "digivolvedFromZone", zone: "trash" }),
  ],
  [
    /^(?:(?:you|this (?:digimon|card)|it) )?(?:digivolved|(?:is )?digivolving) from (?:an? )?(?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) ? { kind: "digivolvedFromMatchesFilter", filter } : undefined;
    },
  ],
  [/^you(?:'ve| have) digivolved this turn$/, () => ({ kind: "youDigivolvedThisTurn" })],
  [/^this digimon has an? \[on play\] effects?$/, () => ({ kind: "selfHasOnPlayEffect" })],
  [/^(?:this digimon )?attack(?:s|ing) (?:a player|players|your opponent)$/, () => ({ kind: "attackTargetsPlayer" })],
  [
    /^this digimon is attacking (?:a player|your opponent)$/,
    () => ({ kind: "allOf", conditions: [{ kind: "triggerAttackerIsSelf" }, { kind: "attackTargetsPlayer" }] }),
  ],
  [
    /^(?:you attack|this digimon attacks|attacking) (?:an opponent's|(?:one of )?your opponent's) (?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter)
        ? { kind: "attackTargetMatchesFilter", filter: { ...filter, controller: "opponent" } }
        : undefined;
    },
  ],
  [
    new RegExp(`^you have (?:an? |(?<none>no ))(?<color>${colors} )?face-up security cards?$`),
    ({ none, color }) => ({
      kind: none ? "youHaveNone" : "youHave",
      filter: { controller: "mine", zone: "security", faceUp: true, ...(color && { colors: [getColor(color.text)] }) },
    }),
  ],
  [
    new RegExp(`^(?:your|(?<theirs>their|your opponent's)) (?<zone>hand|trash|security stack) has ${limit} cards$`),
    ({ theirs, zone, limit: least, all }) => {
      const value = getPrintedCount(all);
      const known = zones[zone?.text ?? ""];
      return known && value !== undefined
        ? {
            kind: "zoneCount",
            seat: theirs ? "opponent" : "mine",
            zone: known,
            op: least?.text === "more" ? "gte" : "lte",
            value,
          }
        : undefined;
    },
  ],
  [
    /^the number of cards in your security stack is less than or equal to your opponent's$/,
    () => ({ kind: "not", condition: { kind: "securityCompare", op: "gt" } }),
  ],
  [
    /^there are (?<count># or more \{cards\})$/,
    ({ count }) => {
      const value = getPrintedCount(count);
      const [filter] = count?.filters ?? [];
      const { kind, ...facts } = filter ?? {};
      return value !== undefined && filter && kind?.join() === "Digimon" && isFieldFilter(filter)
        ? { kind: "totalDigimonCount", op: "gte", value, ...(Object.keys(facts).length > 0 && { filter: facts }) }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^(?:there are|you have|this (?:digimon|tamer) has) (?<count># or more \\{cards\\}) (?:${ownStack}|digivolution cards)$`,
    ),
    ({ count: cards }) => {
      const count = getPrintedCount(cards);
      const [filter] = cards?.filters ?? [];
      return count !== undefined && filter ? { kind: "selfDigivolutionStackCountAtLeast", filter, count } : undefined;
    },
  ],
  [
    new RegExp(`^(?:there are|you have) # or more (?:digivolution )?cards ${ownStack}$`),
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "selfDigivolutionCountAtLeast", value };
    },
  ],
  [/^this (?:digimon|tamer) (?:is linked|has a link card)$/, () => ({ kind: "selfLinkCountAtLeast", value: 1 })],
  [
    /^this (?:digimon|tamer) has # or more link cards$/,
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "selfLinkCountAtLeast", value };
    },
  ],
  [
    /^(?:you have |there(?:'s| is| are) )?(?:an? |(?<count>#) or more )?(?<cards>\{cards\})(?: is| are)? from trash$/,
    ({ count: least, cards }) => {
      const count = getPrintedCount(least);
      const [filter] = cards?.filters ?? [];
      return filter && (count !== undefined || !least)
        ? { kind: "youHave", filter: { ...filter, controller: "mine", zone: "trash" }, ...(count && { count }) }
        : undefined;
    },
  ],
  [
    /^you have (?:an? )?(?<cards>\{cards\}) in (?:the|your) breeding area$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter)
        ? { kind: "youHave", filter: { ...filter, controller: "mine", zone: "breeding" } }
        : undefined;
    },
  ],
  [
    /^there(?:'s| is) (?:an? )?(?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) ? { kind: "anyHas", filter } : undefined;
    },
  ],
  [
    /^all (?:of )?your (?<cards>\{cards\}) have (?<look>.+)$/,
    ({ cards, look }) => {
      const [filter] = cards?.filters ?? [];
      const nameOrTrait = readCardLook(look);
      return filter && isFieldFilter(filter) && !filter.nameOrTrait && nameOrTrait
        ? { kind: "allYoursMatchFilter", filter: { ...filter, nameOrTrait } }
        : undefined;
    },
  ],
  [
    /^one of your (?<cards>\{cards\}) has (?:(?<count>#) or more digivolution cards|(?<look>[^()]+?)(?: ?\(other than (?<excluded>\{cards\}) ?\))?)$/,
    ({ cards, count, look, excluded }) => {
      const [filter] = cards?.filters ?? [];
      const nameOrTrait = readCardLook(look);
      const [exception] = excluded?.filters ?? [];
      const least = getPrintedCount(count);
      if (!filter || !isFieldFilter(filter) || (!least && (!nameOrTrait || filter.nameOrTrait))) {
        return undefined;
      }
      const facts: Filter = least
        ? { digivolutionCardsAtLeast: least }
        : { nameOrTrait, ...(exception?.nameOrTrait && { excludeNameOrTrait: exception.nameOrTrait }) };
      return { kind: "youHave", filter: { ...filter, ...facts, controller: "mine" } };
    },
  ],
  [/^your breeding area is empty$/, () => ({ kind: "breedingAreaEmpty" })],
  [
    /^(?:(?<opponent>your opponent doesn't have|they don't have)|your? don't have) (?<cards>(?:any |an? )?\{cards\})$/,
    (groups) => readBoard({ groups, isPresent: false }),
  ],
  [
    new RegExp(
      `^(?:a )?(?<held>\\{cards\\}(?: or (?:a )?\\{cards\\})?) (?:(?:is|are) )?in (?:this digimon's|its) digivolution cards$`,
    ),
    ({ held }) => {
      const [filter, other] = held?.filters ?? [];
      return filter && { kind: "selfDigivolutionStackMatchesFilter", filter: other ? { or: [filter, other] } : filter };
    },
  ],
  [
    /^(?:you have no|you (?:don't|do not) have (?:any|an?)) (?<cards>\{cards\}) other than (?:an? )?(?<spared>\{cards\})$/,
    ({ cards, spared }) => {
      const { nameOrTrait, ...others } = spared?.filters[0] ?? {};
      return nameOrTrait &&
        others.kind?.join() === "Digimon" &&
        Object.keys(others).length === 1 &&
        isPlainDigimon(cards)
        ? {
            kind: "youHaveNone",
            filter: {
              controller: "mine",
              kind: ["Digimon"],
              excludeNameOrTrait: nameOrTrait.map((look) => (look.match === "text" ? { ...look, match: "any" } : look)),
            },
          }
        : undefined;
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
  [/^it(?:'?s| is) your turn$/, () => ({ kind: "isYourTurn" })],
  [/^it(?:'s| is) (?:your opponent's|their) turn$/, () => ({ kind: "isOpponentsTurn" })],
  [
    /^(?:this digimon|this tamer|it) is (?<state>suspended|unsuspended)$/,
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
  [new RegExp(`^${self} ha(?:s|d) (?<look>(?:the |an? )?\\[\\*\\].+)$`), ({ look }) => readSelfLook(look)],
  [
    new RegExp(`^(?:${self}|this digimon's name) is (?<cards>\\{cards\\})$`),
    ({ cards }) => {
      const reference = cards?.filters[0]?.nameOrTrait?.[0];
      return reference?.match === "nameExact" && Object.keys(cards?.filters[0] ?? {}).length === 1
        ? { kind: "selfHasName", names: reference.tokens }
        : undefined;
    },
  ],
];

export function readPrintedCondition(clause: FoldedClause): Condition | undefined {
  return readSingleCondition(clause) ?? readSharedHolder(clause) ?? joinConditions(clause);
}

function readSingleCondition(clause: FoldedClause): Condition | undefined {
  return (
    readFirstMatch({ clause, forms }) ??
    readBoardCondition(clause) ??
    readCountCondition(clause) ??
    readStackCondition(clause) ??
    readMovedCondition(clause) ??
    readEventCondition(clause)
  );
}

const sharedHolder = new RegExp(
  `^you have (?<first>[^,]+?),? (?<joiner>and|or) (?<second>(?:(?:an?|no|${limit}) )?(?:\\{cards\\}(?: with different names)?|security cards|cards from hand))$`,
);

function readSharedHolder(clause: FoldedClause): Condition | undefined {
  const { first, joiner, second } = matchFoldedClause({ clause, pattern: sharedHolder }) ?? {};
  const conditions = [first, second].map(
    (held) => held && readSingleCondition({ ...held, text: `you have ${held.text}` }),
  );
  const known = conditions.filter((condition) => condition !== undefined);
  if (known.length < conditions.length) {
    return undefined;
  }
  const filters = known.map((condition) => (isOwnedKind(condition) ? condition.filter : undefined));
  const [one, other] = filters;
  if (joiner?.text === "or" && one && other) {
    return { kind: "youHave", filter: { controller: "mine", or: filters.map(withoutOwner) } };
  }
  return { kind: joiner?.text === "or" ? "anyOf" : "allOf", conditions: known };
}

function isOwnedKind({ kind, count }: Condition): boolean {
  return kind === "youHave" && count === undefined;
}

function withoutOwner({ controller: _, ...filter }: Filter = {}): Filter {
  return filter;
}

function joinConditions(clause: FoldedClause): Condition | undefined {
  for (const [joiner, kind] of [
    ["and", "allOf"],
    ["or", "anyOf"],
  ] as const) {
    const joined = matchFoldedClause({
      clause,
      pattern: new RegExp(
        `^(?<first>.+?)(?:,| )${joiner} (?:if |while )?(?<second>(?:(?:you|your|this|it|there|is|has|there's) |(?:an? )?\\{cards\\} (?:is|are) in ).+)$`,
      ),
    });
    const first = joined?.first && readSingleCondition(joined.first);
    const second =
      first && joined?.second && readPrintedCondition(nameSubject({ first: joined.first, second: joined.second }));
    const isMixed = [first, second].some((side) => side && side.kind !== kind && /^(?:all|any)Of$/.test(side.kind));
    if (first && second) {
      return isMixed ? undefined : { kind, conditions: [first, second] };
    }
  }
  return undefined;
}

type JoinedParams = { first: FoldedClause | undefined; second: FoldedClause };

function nameSubject({ first, second }: JoinedParams): FoldedClause {
  const isShared = first?.text.startsWith("this digimon ") && /^(?:is|has) /.test(second.text);
  return isShared ? { ...second, text: `this digimon ${second.text}` } : second;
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

function isPlainDigimon(cards: FoldedClause | undefined): boolean {
  return JSON.stringify(cards?.filters) === '[{"kind":["Digimon"]}]';
}
