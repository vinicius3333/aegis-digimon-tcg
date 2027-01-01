import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getTrashAndStackCards } from "#api/customCards/suggestion/printed/getTrashAndStackCards";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const holder = "(?:(?<opponent>your opponent has|they have)|you have)";
const amount = "(?:exactly )?#(?: or (?<bound>more|fewer|less))?";
const sameOrMore = "(?:as many or (?<bound>more|fewer)|as many)";
const zones: Readonly<Record<string, Condition["zone"]>> = {
  hand: "hand",
  trash: "trash",
  "security stack": "security",
};

const forms: readonly PrintedForm<Condition>[] = [
  [
    new RegExp(`^${holder} ${amount} memory(?: or (?<late>more|less))?$`),
    ({ opponent, bound, late, all }) => {
      const value = getNumber(all);
      const limit = (bound ?? late)?.text;
      if (value === undefined || (bound && late)) {
        return undefined;
      }
      const controller = opponent ? ("opponent" as const) : ("mine" as const);
      const least: Condition = { kind: "memoryAtLeast", value, controller };
      const most: Condition = { kind: "memoryAtMost", value, controller };
      return limit ? (limit === "more" ? least : most) : { kind: "allOf", conditions: [most, least] };
    },
  ],
  [
    new RegExp(
      `^(?:${holder}|(?<unowned>there are)) (?:(?<none>no)|${amount}) (?:(?<security>security) cards?|cards? (?:in|from) (?:(?:your|(?<theirs>their|your opponent's)) )?(?<zone>hand|trash|security stack))$`,
    ),
    ({ opponent, unowned, none, bound, security, theirs, zone, all }) => {
      const value = none ? 0 : getNumber(all);
      const known = zones[security ? "security stack" : (zone?.text ?? "")];
      return known && value !== undefined && !(unowned && security)
        ? {
            kind: "zoneCount",
            seat: opponent || theirs ? "opponent" : "mine",
            zone: known,
            op: none ? "lte" : getOperator(bound),
            value,
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^either player has ${amount} cards? (?:in|from) (?:(?:their|the) )?(?<zone>hand|trash|security stack)$`,
    ),
    ({ bound, zone, all }) => {
      const value = getNumber(all);
      const known = zones[zone?.text ?? ""];
      const sides = ["mine", "opponent"] as const;
      return known && value !== undefined
        ? {
            kind: "anyOf",
            conditions: sides.map((seat) => ({ kind: "zoneCount", seat, zone: known, op: getOperator(bound), value })),
          }
        : undefined;
    },
  ],
  [
    /^(?:the total (?:number of )?cards in both players' (?<named>trashes|security stacks) (?:is|are) (?<total># or (?:more|fewer|less))|there are (?<count># or (?:more|fewer|less)) (?:total )?cards in both players' (?<zone>trashes|security stacks))$/,
    ({ named, total, count, zone }) => {
      const printed = total ?? count;
      const value = getNumber(printed);
      const kind = (named ?? zone)?.text === "trashes" ? "combinedTrashCount" : "totalSecurityCount";
      return value === undefined ? undefined : { kind, op: printed?.text.endsWith("more") ? "gte" : "lte", value };
    },
  ],
  [
    new RegExp(
      `^${holder} ${sameOrMore} (?:total )?(?<cards>\\{cards\\}|security cards|digivolution cards) as (?<rival>you|your opponent)(?: or (?<late>more|fewer))?$`,
    ),
    ({ opponent, bound, cards, rival, late }) => {
      const limit = (bound ?? late)?.text;
      const [filter] = cards?.filters ?? [];
      if (!limit || (bound && late) || Boolean(opponent) !== (rival?.text === "you")) {
        return undefined;
      }
      if (cards?.text === "security cards") {
        const isMineMost = Boolean(opponent) === (limit === "more");
        return { kind: "not", condition: { kind: "securityCompare", op: isMineMost ? "gt" : "lt" } };
      }
      return filter && isFieldFilter(filter)
        ? {
            kind: "boardCountCompare",
            left: opponent ? "opponent" : "mine",
            op: limit === "more" ? "gte" : "lte",
            right: opponent ? "mine" : "opponent",
            filter,
          }
        : undefined;
    },
  ],
  [
    /^you have as many or fewer security cards as this digimon has face-down digivolution cards$/,
    () => ({ kind: "securityAtMostSelfFaceDownDigivolutionCards" }),
  ],
  [
    /^your (?<cards>\{cards\}) have (?<count>#) or more (?:total )?colors$/,
    ({ cards, count }) => {
      const value = getPrintedCount(count);
      const [filter] = cards?.filters ?? [];
      const { kind = [], ...facts } = filter ?? {};
      if (value === undefined || !filter || kind.join() !== "Tamer" || !isFieldFilter(filter)) {
        return undefined;
      }
      const limits = Object.keys(facts).length > 0 && { filter: facts };
      return { kind: "zoneColorCount", cardType: "Tamer", ...limits, op: "gte", value };
    },
  ],
  [
    /^there are # or (?:more total|(?<most>fewer|less)(?: total)?) (?<cards>\{cards\})$/,
    ({ most, cards, all }) => {
      const value = getPrintedCount(all);
      const [filter] = cards?.filters ?? [];
      if (value === undefined || !filter || !isFieldFilter(filter)) {
        return undefined;
      }
      const { kind = [], ...facts } = filter;
      const least = most ? value + 1 : value;
      const limits = Object.keys(facts).length > 0 && { filter: facts };
      const condition: Condition =
        kind.join() === "Digimon"
          ? { kind: "totalDigimonCount", op: "gte", value: least, ...limits }
          : { kind: "anyHas", filter, countMin: least };
      return most ? { kind: "not", condition } : condition;
    },
  ],
  [
    /^(?:there are|you have) # or more (?:total )?(?<cards>\{cards\}) from trash and (?:in )?your (?<hosts>\{cards\})'s digivolution cards$/,
    (groups) => {
      const count = getPrintedCount(groups.all);
      const filter = getTrashAndStackCards(groups);
      return count !== undefined && filter ? { kind: "youHave", filter, count } : undefined;
    },
  ],
  [
    new RegExp(`^${holder} (?<count># or more) (?<cards>\\{cards\\}) with different names$`),
    ({ opponent, count, cards }) => {
      const value = getPrintedCount(count);
      const [filter] = cards?.filters ?? [];
      return value !== undefined && filter && isFieldFilter(filter)
        ? {
            kind: "permanentCount",
            seat: opponent ? "opponent" : "mine",
            filter: { ...filter, distinctNames: true },
            op: "gte",
            value,
          }
        : undefined;
    },
  ],
];

export function readCountCondition(clause: FoldedClause): Condition | undefined {
  return readFirstMatch({ clause, forms });
}

function getNumber(clause: FoldedClause | undefined): number | undefined {
  const [value] = clause?.values ?? [];
  return typeof value === "number" ? value : undefined;
}

function getOperator(bound: FoldedClause | undefined): "eq" | "gte" | "lte" {
  if (!bound) {
    return "eq";
  }
  return bound.text === "more" ? "gte" : "lte";
}
