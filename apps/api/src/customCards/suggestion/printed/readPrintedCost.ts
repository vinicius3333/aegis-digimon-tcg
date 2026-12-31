import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const self = "this (?:digimon|tamer)";
const loose = String.raw`(?<cards># (?:\{cards\}|cards?))`;
const permanents = String.raw`(?<cards># (?<owner>of your )?\{cards\})`;
const topSecurity =
  "(?:your top (?<count># )?security cards?|the top (?:(?<more># )?cards|card) of your security stack)";

const forms: readonly PrintedForm<Cost>[] = [
  [new RegExp(`^suspending ${self}$`), () => ({ kind: "suspend", target: selfTarget })],
  [new RegExp(`^unsuspending ${self}$`), () => ({ kind: "unsuspend", target: selfTarget })],
  [new RegExp(`^deleting ${self}$`), () => ({ kind: "deleteOwn", target: selfTarget })],
  [
    new RegExp(`^returning ${self} to (?:the bottom of (?:the|your) deck|(?<hand>hand))$`),
    ({ hand }) => ({ kind: "return", target: selfTarget, to: hand ? "hand" : "deckBottom" }),
  ],
  [
    new RegExp(`^(?<verb>suspending|deleting) ${permanents}$`),
    ({ verb, cards, owner }) => {
      const target = readFieldTarget({ cards, controller: owner ? "mine" : "any" });
      return target && { kind: verb?.text === "suspending" ? "suspend" : "deleteOwn", target };
    },
  ],
  [
    /^returning (?<cards># of your \{cards\}) to (?:the bottom of (?:the|your) deck|(?<hand>hand))$/,
    ({ cards, hand }) => {
      const target = readFieldTarget({ cards, controller: "mine" });
      return target && { kind: "return", target, to: hand ? "hand" : "deckBottom" };
    },
  ],
  [
    new RegExp(`^trashing ${loose} from hand$`),
    ({ cards }) => {
      const target = readLooseTarget({ cards, zone: "hand" });
      return target && { kind: "trash", target };
    },
  ],
  [
    new RegExp(`^trashing ${topSecurity}$`),
    ({ count, more }) => ({
      kind: "trash",
      target: {
        filter: { controller: "mine", zone: "security", position: "top" },
        count: getPrintedCount(count ?? more) ?? 1,
      },
    }),
  ],
  [
    /^adding (?:your top security card|the top card of your security stack) to hand$/,
    () => ({ kind: "securityToHand", controller: "mine", count: 1 }),
  ],
  [
    /^trashing (?<cards>(?:any )?# (?:of (?:this digimon's|its) (?<zone>digivolution|link) cards|(?<only>digivolution|link) cards? (?:of|from|under) this digimon))$/,
    ({ cards, zone, only }) => {
      const count = getPrintedCount(cards);
      return count === undefined
        ? undefined
        : {
            kind: "trash",
            target: {
              filter: {
                isSelfRef: true,
                zone: (zone ?? only)?.text === "link" ? "linked" : "digivolutionCards",
              },
              count,
            },
          };
    },
  ],
  [
    new RegExp(`^returning ${loose} from (?<zone>hand|trash) to the (?<end>top|bottom) of (?:the|your) deck$`),
    ({ cards, zone, end }) => {
      const target = readLooseTarget({ cards, zone: zone?.text === "hand" ? "hand" : "trash" });
      return target && { kind: "return", target, to: end?.text === "top" ? "deckTop" : "deckBottom" };
    },
  ],
  [
    new RegExp(`^placing ${loose} from (?<zone>hand|trash) (?:at|on) the (?<end>top|bottom) of your security stack$`),
    ({ cards, zone, end }) => placeInSecurity({ cards, zone, end }),
  ],
  [
    new RegExp(`^placing ${loose} from (?<zone>hand|trash) as your (?<end>top|bottom) security card$`),
    ({ cards, zone, end }) => placeInSecurity({ cards, zone, end }),
  ],
  [
    new RegExp(
      `^placing ${loose} from (?<zone>hand|trash) (?<face>face down )?(?:as this digimon's bottom digivolution card|under this digimon)$`,
    ),
    ({ cards, zone, face }) => {
      const source = zone?.text === "hand" ? "hand" : "trash";
      const target = readLooseTarget({ cards, zone: source });
      return (
        target && {
          kind: "place",
          target: { ...target, from: [source] },
          destination: "digivolutionStack",
          position: "bottom",
          host: "self",
          ...(face && { faceDown: true }),
        }
      );
    },
  ],
  [
    /^placing (?<cards># of your \{cards\}) (?:as this digimon's bottom digivolution card|under this digimon(?: as its bottom digivolution card)?)$/,
    ({ cards }) => {
      const target = readFieldTarget({ cards, controller: "mine" });
      return target?.filter.excludeSelf
        ? {
            kind: "place",
            targetIsPermanent: true,
            shedOwnCards: true,
            target,
            destination: "digivolutionStack",
            position: "bottom",
            host: "self",
          }
        : undefined;
    },
  ],
  [
    /^paying # (?:cost|memory)$/,
    ({ all }) => {
      const memory = getPrintedCount(all);
      return memory === undefined ? undefined : { kind: "payMemory", memory };
    },
  ],
];

export function readPrintedCost(clause: FoldedClause): Cost | undefined {
  const cost = readFirstMatch({ clause, forms });
  if (cost) {
    return cost;
  }
  const joined = matchFoldedClause({ clause, pattern: /^(?<first>.+?) and (?<second>[a-z]+ing .+)$/ });
  const first = joined?.first && readFirstMatch({ clause: joined.first, forms });
  const second = first && joined?.second && readFirstMatch({ clause: joined.second, forms });
  return first && second && { kind: "compound", costs: [first, second] };
}

type FieldParams = { cards: FoldedClause | undefined; controller: "mine" | "any" };

function readFieldTarget({ cards, controller }: FieldParams): Cost["target"] {
  const [filter] = cards?.filters ?? [];
  const count = getPrintedCount(cards);
  return filter && count !== undefined && isFieldFilter(filter)
    ? { filter: { ...filter, controller }, count }
    : undefined;
}

type LooseParams = { cards: FoldedClause | undefined; zone: NonNullable<Filter["zone"]> };

function readLooseTarget({ cards, zone }: LooseParams): Cost["target"] {
  const count = getPrintedCount(cards);
  return count === undefined ? undefined : { filter: { ...cards?.filters[0], controller: "mine", zone }, count };
}

type SecurityParams = Record<"cards" | "zone" | "end", FoldedClause | undefined>;

function placeInSecurity({ cards, zone, end }: SecurityParams): Cost | undefined {
  const target = readLooseTarget({ cards, zone: zone?.text === "hand" ? "hand" : "trash" });
  return (
    target && {
      kind: "place",
      target,
      destination: "security",
      position: end?.text === "top" ? "top" : "bottom",
    }
  );
}
