import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { trashReturnForms } from "#api/customCards/suggestion/printed/trashReturnForms";

const then = String.raw`(?:,and | and |\.(?:then,|if you do,)?)`;
const deck = "(?:(?:the|their|its) )?(?:(?:owner's|owners') )?deck";
const rivals = "(?:your opponent's|their)";
const underSelf = String.raw`(?:under this (?:digimon|tamer)(?: as its bottom digivolution cards?)?|as this (?:digimon|tamer)'s bottom digivolution cards?|in this (?:digimon|tamer|card)'s digivolution cards)`;

export const lastHiddenZoneForms: readonly PrintedForm<Action>[] = [
  ...trashReturnForms,
  [
    /^reveal (?<cards># (?:\{cards\}|cards?)) from hand and place it (?:on|at) (?:the )?(?<end>top|bottom) of your security stack face[ -]down if it is an? (?<look>\{cards\})$/,
    ({ cards, end, look }) => {
      const [securityFilter] = look?.filters ?? [];
      return securityFilter && getPrintedCount(cards) === 1
        ? {
            kind: "HandRevealAdd",
            target: { filter: { ...cards?.filters[0], controller: "mine", zone: "hand" }, count: 1 },
            securityFilter,
            toTop: end?.text === "top",
          }
        : undefined;
    },
  ],
  [
    /^(?<choice>you may )?play (?<cards># \{cards\}) from (?<zone>hand|trash) for (?:its|the) (?:(?:memory|play) )?cost and may use cards from (?<materials>hand|trash) as digixros materials$/,
    ({ choice, cards, zone, materials }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) && getPrintedCount(cards) === 1
        ? {
            kind: "PlayFromZone",
            target: { filter: { ...filter, controller: "mine" }, count: 1 },
            from: getPrintedZones(zone?.text),
            payCost: true,
            ...(choice && { optional: true }),
            digiXrosMaterialsFrom: getPrintedZones(materials?.text),
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^return all (?:of the )?digivolution cards (?:of|under|from) (?<target># of ${rivals} \\{cards\\}) to (?:the bottom of )?${deck}(?<order> in any order)?${then}return (?:that digimon|it) to the bottom of ${deck}$`,
    ),
    ({ target: printed, order }) => {
      const target = readPrintedTarget({ clause: printed });
      return target?.count === 1
        ? {
            kind: "Return",
            target,
            to: "deckBottom",
            returnDigivolutionCardsFirst: true,
            ...(order && { order: "any" }),
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^choose (?<count>#) cards? (?:in|from) your opponent's hand without looking${then}place (?:it|them|that card|those cards) as (?:any|#) of ${rivals} (?<hosts>\\{cards\\})'s bottom digivolution cards?(?: or under (?:any|#) of ${rivals} (?<others>\\{cards\\}))?$`,
    ),
    ({ count: printed, hosts, others }) => {
      const count = getPrintedCount(printed);
      const host = joinKinds([hosts, others].flatMap((cards) => cards?.filters ?? []));
      return count !== undefined && host
        ? {
            kind: "PlaceUnder",
            target: { filter: { controller: "opponent", zone: "hand" }, count, from: ["hand"] },
            blind: true,
            underFilter: { ...host, controller: "opponent" },
            position: "bottom",
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^place (?<first># \\{cards\\}) and (?<second># \\{cards\\}) from trash ${underSelf}(?<order> in any order)?$`,
    ),
    ({ first, second, order }) => {
      const names = [first, second].flatMap((cards) => getSingleName(cards) ?? []);
      return new Set(names).size === 2
        ? {
            kind: "PlaceUnder",
            target: {
              filter: { controller: "mine", zone: "trash" },
              count: names.length,
              requiredNamesExactUpTo: names,
              from: ["trash"],
            },
            underFilter: selfTarget.filter,
            position: "bottom",
            ...(order && { order: "any" }),
          }
        : undefined;
    },
  ],
  [
    /^place all (?<cards>\{cards\}) (?:in|from) (?<source># of your (?:\{cards\}|digimon))'s? digivolution cards under (?<host># of your \{cards\})$/,
    ({ cards, source, host: printed }) => {
      const target = readPrintedTarget({ clause: source });
      const host = readPrintedTarget({ clause: printed });
      const isDigimonOnly = JSON.stringify(cards?.filters) === '[{"kind":["Digimon"]}]';
      return isDigimonOnly && target?.count === 1 && host?.count === 1
        ? {
            kind: "PlaceUnder",
            target,
            fromSelectedPermanentDigivolutionCards: true,
            underFilter: host.filter,
            position: "bottom",
            order: "any",
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^declare # card category\\.(?:then,)?reveal the top card of your opponent's deck\\.if (?:that card|it)(?: is|'s) (?:of )?the declared category,(?<target>this digimon|# of your \\{cards\\}) isn't affected by (?:the )?effects of that (?:card )?category (?<duration>${printedPatterns.duration})\\.return (?:the revealed|that) card to the top or (?:the )?bottom of (?:your opponent's|their|the) deck$`,
    ),
    ({ all, target: printed, duration: lasting }) => {
      const target = readPrintedTarget({ clause: printed });
      const duration = readPrintedDuration({ clause: lasting });
      return target && duration && all?.values[0] === 1
        ? { kind: "DeclareCategoryImmunity", target, controller: "opponent", duration }
        : undefined;
    },
  ],
  [
    /^your opponent trashes (?<count>#) cards (?:in|from) their hand or security stack$/,
    ({ count: printed }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : {
            kind: "Trash",
            chooser: "opponent",
            target: { filter: { controller: "opponent", zone: ["hand", "security"] }, count },
          };
    },
  ],
  [
    new RegExp(
      `^reduce the play costs? of (?<target>all of (?:${rivals}|your) \\{cards\\}) by (?<amount>#) ${printedPatterns.duration.replace("(?:", "(?<duration>")}$`,
    ),
    ({ target: printed, amount: reduction, duration }) => {
      const target = readPrintedTarget({ clause: printed });
      const amount = getPrintedCount(reduction);
      return target?.count === "all" && amount !== undefined && duration?.text === "for the turn"
        ? {
            kind: "CostModifier",
            mode: "reduce",
            costType: "play",
            amount,
            existingPermanent: true,
            target: { ...target, filter: { ...target.filter, zone: "battleArea" } },
            duration: "forTheTurn",
          }
        : undefined;
    },
  ],
  [
    /^trash (?:any number of )?cards from the top of your security stack until (?:you have|there are) (?<left>#) (?:or more )?(?:remaining|left)$/,
    ({ left, all }) => {
      const leaveCount = getPrintedCount(left);
      return leaveCount === undefined
        ? undefined
        : {
            kind: "SecurityManipulation",
            op: "trashTop",
            controller: "mine",
            leaveCount,
            ...(all?.text.includes("any number of") && { upTo: true }),
          };
    },
  ],
];

function getSingleName(cards: FoldedClause | undefined): string | undefined {
  const [filter, ...others] = cards?.filters ?? [];
  const names = filter && isNameOnlyFilter(filter) ? (filter.nameOrTrait ?? []).flatMap(({ tokens }) => tokens) : [];
  return getPrintedCount(cards) === 1 && others.length === 0 && names.length === 1 ? names[0] : undefined;
}

function joinKinds(filters: readonly Filter[]): Filter | undefined {
  const [only, ...others] = filters;
  if (others.length === 0) {
    return only && isFieldFilter(only) ? only : undefined;
  }
  return filters.every((filter) => Object.keys(filter).join() === "kind")
    ? { kind: filters.flatMap(({ kind }) => kind ?? []) }
    : undefined;
}
