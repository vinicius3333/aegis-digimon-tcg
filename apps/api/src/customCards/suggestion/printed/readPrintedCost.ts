import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readActionCost } from "#api/customCards/suggestion/printed/readActionCost";
import { readFieldCost } from "#api/customCards/suggestion/printed/readFieldCost";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { readPlacedCost } from "#api/customCards/suggestion/printed/readPlacedCost";
import { readSecurityCost } from "#api/customCards/suggestion/printed/readSecurityCost";
import { readStackCost } from "#api/customCards/suggestion/printed/readStackCost";
import { restateCost } from "#api/customCards/suggestion/printed/restateCost";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = PrintedPartParams & Pick<ReadingContext, "event" | "watched">;

const hiddenHand =
  /^(?:choosing cards (?:from|in) your opponent's hand without looking and returning them|returning cards from your opponent's hand without looking) to the bottom of the deck so that (?:it has (?<left>#) left|(?<rest>#) remain)$/;
const forms: readonly PrintedForm<Cost>[] = [
  [
    /^trashing (?<cards>(?<upTo>up to )?# (?:\{cards\}|cards?)) from hand$/,
    ({ cards, upTo }) => {
      const target = readLooseTarget({ cards, zone: "hand" });
      return target && { kind: "trash", target: { ...target, ...(upTo && { upTo: true }) } };
    },
  ],
  [
    /^trashing (?<cards># \{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      const isLoose = filter && !isNameOnlyFilter(filter) && !filter.or && filter.kind?.join() !== "Option";
      const target = isLoose ? readLooseTarget({ cards, zone: "hand" }) : undefined;
      return target && { kind: "trash", target };
    },
  ],
  [
    /^returning (?<cards># (?:\{cards\}|cards?)) from (?<zone>hand or trash|trash or hand|hand|trash) to the (?<end>top|bottom) of (?:the|your) (?:(?<egg>\{cards\}) )?deck$/,
    ({ cards, zone, end, egg }) => {
      const target = readLooseTarget({ cards, zone: zone?.text.includes(" or ") ? ["hand", "trash"] : getZone(zone) });
      const isOtherDeck = egg && !(isDigiEgg(egg) && isDigiEgg(cards) && end?.text === "bottom");
      return target && !isOtherDeck
        ? { kind: "return", target, to: end?.text === "top" ? "deckTop" : "deckBottom" }
        : undefined;
    },
  ],
  [
    /^returning (?<cards># \{cards\}) from trash or (?:your (?<hosts>\{cards\})|this digimon)'s digivolution cards to the bottom of (?:the|your) (?<egg>\{cards\}) deck$/,
    ({ cards, hosts, egg }) => {
      const [filter] = cards?.filters ?? [];
      const isAnyHost = !hosts || JSON.stringify(hosts.filters) === '[{"kind":["Digimon"]}]';
      const target =
        filter && (isNameOnlyFilter(filter) || isDigiEgg(cards)) && isDigiEgg(egg) && isAnyHost
          ? readLooseTarget({ cards, zone: ["trash", "digivolutionCards"] })
          : undefined;
      return target && hosts ? { kind: "return", target } : undefined;
    },
  ],
  [
    /^returning (?<cards>up to # (?:\{cards\}|cards?)) from trash to the (?<end>top|bottom) of (?:the|your) deck$/,
    ({ cards, end }) => {
      const target = readLooseTarget({ cards, zone: "trash" });
      return (
        target && {
          kind: "return",
          target: { ...target, upTo: true },
          to: end?.text === "top" ? "deckTop" : "deckBottom",
        }
      );
    },
  ],
  [
    /^returning (?<cards># (?:\{cards\}|cards?)) (?:in|from) (?:both players' )?trashes to the bottom of (?:the|your) deck$/,
    ({ cards }) => {
      const target = readLooseTarget({ cards, zone: "trash" });
      return (
        target && {
          kind: "return",
          target: { ...target, filter: { ...target.filter, controller: "any" } },
          to: "deckBottom",
        }
      );
    },
  ],
  [
    /^returning (?<first># \{cards\}) and (?<second># \{cards\}) from hand to the bottom of (?:the|your) deck$/,
    ({ first, second }) => {
      const names = [first, second].map((cards) => (getPrintedCount(cards) === 1 ? getExactName(cards) : undefined));
      const [name, otherName] = names;
      return name !== undefined && otherName !== undefined && name !== otherName
        ? {
            kind: "return",
            target: {
              filter: { controller: "mine", zone: "hand" },
              count: 2,
              requiredNamesExact: [name, otherName],
            },
            to: "deckBottom",
          }
        : undefined;
    },
  ],
  [
    /^returning (?<first># \{cards\}) and (?<second># \{cards\})(?: and (?<third># \{cards\}))? from trash to the bottom of (?:the|your) deck(?: in any order)?$/,
    ({ first, second, third }) => {
      const cards = [first, second, third].filter((single) => single !== undefined);
      const names = cards.map((single) => (getPrintedCount(single) === 1 ? getExactName(single) : undefined));
      const targets = cards.map((single) => readLooseTarget({ cards: single, zone: "trash" }));
      return names.every((name) => name !== undefined) && new Set(names).size === names.length
        ? {
            kind: "compound",
            costs: targets.map((target) => ({ kind: "return", target, to: "deckBottom" })),
            orderReturnedCards: true,
          }
        : undefined;
    },
  ],
  [
    hiddenHand,
    ({ left, rest }) => {
      const leaveInZone = getPrintedCount(left ?? rest);
      return leaveInZone === undefined
        ? undefined
        : {
            kind: "return",
            target: { filter: { controller: "opponent", zone: "hand" }, count: "all" },
            to: "deckBottom",
            leaveInZone,
            selectionHidden: true,
            ownerInspectsSelection: true,
          };
    },
  ],
];

const ownForms: readonly PrintedForm<Cost>[] = [
  [/^trashing this card$/, () => ({ kind: "trash", target: selfTarget })],
];

const triggerTarget: Target = { filter: {}, count: 1, sourceRef: "triggerSubject" };

const trashForms: readonly PrintedForm<Cost>[] = [
  [
    /^returning this card to the (?<end>top|bottom) of (?:the|your) deck$/,
    ({ end }) => ({
      kind: "return",
      target: { ...selfTarget, filter: { isSelfRef: true, zone: "trash" } },
      to: end?.text === "top" ? "deckTop" : "deckBottom",
    }),
  ],
];

export function readPrintedCost({ clause: printed, subject, cardPlace, event, watched }: Params): Cost | undefined {
  const sameLevel =
    subject?.sourceRef === "triggerSubject" || watched === "onDeletionOf" ? readSameLevelCost(printed) : undefined;
  if (sameLevel) {
    return sameLevel;
  }
  const isInTrash = cardPlace === CardPlace.TRASH.value;
  const paidSubject = event && !subject ? triggerTarget : subject;
  const clause = restateCost({ clause: printed, subject: paidSubject });
  const readSingleCost = (single: FoldedClause): Cost | undefined =>
    readFirstMatch({
      clause: single,
      forms: isInTrash ? [...forms, ...trashForms] : [...forms, ...ownForms],
      subject,
    }) ??
    readFieldCost({ clause: single, subject }) ??
    readSecurityCost(single) ??
    readActionCost(single) ??
    readPlacedCost({ clause: single, subject: paidSubject, isInTrash }) ??
    readStackCost({ clause: single, subject: paidSubject });
  const cost = readSingleCost(clause);
  if (cost) {
    return cost;
  }
  const joined = matchFoldedClause({ clause, pattern: /^(?<first>.+?) and (?<second>[a-z]+ing .+)$/ });
  const first = joined?.first && readSingleCost(joined.first);
  const second = first && joined?.second && readSingleCost(joined.second);
  return first && second && { kind: "compound", costs: [first, second] };
}

function readSameLevelCost(clause: FoldedClause): Cost | undefined {
  const { cards } =
    matchFoldedClause({ clause, pattern: /^trashing (?<cards># (?:\{cards\}|cards?)) of the same level from hand$/ }) ??
    {};
  const target = readLooseTarget({ cards, zone: "hand" });
  return target && { kind: "trash", target: { ...target, filter: { ...target.filter, levelEqTriggerSource: true } } };
}

function getZone(zone: FoldedClause | undefined): "hand" | "trash" {
  return zone?.text === "hand" ? "hand" : "trash";
}

function isDigiEgg(cards: FoldedClause | undefined): boolean {
  return JSON.stringify(cards?.filters) === '[{"kind":["DigiEgg"]}]';
}

function getExactName(cards: FoldedClause | undefined): string | undefined {
  const [filter] = cards?.filters ?? [];
  const [name, ...others] =
    filter && isNameOnlyFilter(filter) ? (filter.nameOrTrait?.flatMap(({ tokens }) => tokens) ?? []) : [];
  return others.length === 0 ? name : undefined;
}

type LooseParams = { cards: FoldedClause | undefined; zone: NonNullable<Filter["zone"]> };

function readLooseTarget({ cards, zone }: LooseParams): Cost["target"] {
  const count = getPrintedCount(cards);
  return count === undefined ? undefined : { filter: { ...cards?.filters[0], controller: "mine", zone }, count };
}
