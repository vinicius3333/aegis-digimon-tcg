import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { costHost } from "#api/customCards/suggestion/printed/costHost";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isTamerFilter } from "#api/customCards/suggestion/printed/isTamerFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPaidSelf } from "#api/customCards/suggestion/printed/readPaidSelf";
import { readEitherHost } from "#api/customCards/suggestion/printed/readEitherHost";
import { readPrintedHost } from "#api/customCards/suggestion/printed/readPrintedHost";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { clause: FoldedClause; subject: Target | undefined; isInTrash: boolean };
type SecurityParams = { target: Target; destination: FoldedClause | undefined; isPermanent?: boolean };
type HostParams = Omit<SecurityParams, "isPermanent"> & { subject: Target | undefined };

const loose = String.raw`(?:any )?(?<cards># (?:(?:of your )?\{cards\}|cards?))`;
const several = String.raw`(?:any |(?<upTo>up to ))?(?<cards># (?:(?:of your )?\{cards\}|cards?))(?<numbers> (?:and|with) different card numbers)?`;
const source = String.raw`from (?<source>hand or trash|trash or hand|hand|trash|under your \{cards\} or (?:your )?trash|trash or (?:from )?under your \{cards\})`;
const inSecurity =
  /^(?:face (?<face>up|down) )?(?:(?:at |on )?(?:the )?(?<end>top or bottom|top|bottom) of (?<owner>your|its owner's|their|your opponent's) security stack|as (?<holder>your|the|their) (?:face-(?<front>up) )?(?<place>top or bottom|top|bottom) security cards?)(?: face (?<after>up|down))?$/;
const securityPositions: Readonly<Record<string, "choice" | "top">> = { "top or bottom": "choice", top: "top" };
const atStackBottom =
  /^(?:as (?:its|this digimon's) bottom digivolution card|(?:at|on) the bottom of (?:its|this digimon's) digivolution cards)$/;
const underTrigger =
  /^(?:under (?:that|those) digimon(?: as (?:its bottom|one of its) digivolution cards?)?|as (?:any of )?(?:that|those) digimon's bottom digivolution cards?|as any of their bottom digivolution cards?)$/;

const looseForms: readonly PrintedForm<Cost>[] = [
  [
    new RegExp(`^${several} ${source} (?<destination>.+)$`),
    ({ cards, upTo, numbers, source: zone, destination }, subject) => {
      const counted = readLooseCards({ cards, zone });
      const target = counted && {
        ...counted,
        ...(upTo && { upTo: true }),
        ...(numbers && { distinctCardNumbers: true }),
      };
      return (
        target &&
        (placeInSecurity({ target, destination }) ??
          placeUnder({ target, destination, subject }) ??
          placeInBattleArea({ target, destination }))
      );
    },
  ],
  [
    new RegExp(String.raw`^(?<first># \{cards\}) and (?<second>(?:# )?\{cards\}) ${source} (?<destination>.+)$`),
    ({ first, second, source: zone, destination }, subject) => {
      const materials = [first, second && { ...second, values: second.values.length ? second.values : [1] }];
      const targets = materials.map((cards) => readLooseCards({ cards, zone }));
      const [main, other] = targets;
      const cost =
        main?.count === 1 && other?.count === 1 ? placeUnder({ target: main, destination, subject }) : undefined;
      if (!cost || !other || cost.host === "self") {
        return undefined;
      }
      return {
        kind: "compound",
        costs: [
          cost,
          { ...cost, target: other, bindHostAs: undefined, host: { filter: { boundRef: costHost }, count: 1 } },
        ],
        orderPlacedCards: true,
      };
    },
  ],
  [
    /^(?:your deck's top card|the top card of your deck) (?<destination>.+)$/,
    ({ destination }, subject) => {
      const cost = placeUnder({
        target: { filter: { controller: "mine" }, count: 1, from: ["deck"] },
        destination,
        subject,
      });
      return cost?.host === "self" && cost.position === "bottom" && cost.faceDown ? cost : undefined;
    },
  ],
  [
    /^your top security card (?<destination>.+)$/,
    ({ destination }, subject) => {
      const cost = placeUnder({
        target: { filter: { controller: "mine", zone: "security", position: "top" }, count: 1, from: ["security"] },
        destination,
        subject,
      });
      return cost?.faceDown ? cost : undefined;
    },
  ],
  [
    /^(?<cards># of this (?:digimon|tamer)'s link cards) (?<destination>.+)$/,
    ({ cards, destination }, subject) => {
      const count = getPrintedCount(cards);
      return count === undefined
        ? undefined
        : placeUnder({
            target: { filter: { isSelfRef: true, zone: "linked" }, count, from: ["linked"] },
            destination,
            subject,
          });
    },
  ],
  [
    new RegExp(
      `^${loose} from under (?:any of |one of |(?<one>#) of )?your (?<holder>\\{cards\\}) (?<destination>.+)$`,
    ),
    ({ cards, one, holder, destination }, subject) => {
      const count = getPrintedCount(cards);
      const isSameStack = !one || (getPrintedCount(one) === 1 && count === 1);
      return count !== undefined && isSameStack && JSON.stringify(holder?.filters) === '[{"kind":["Tamer"]}]'
        ? placeUnder({
            target: {
              filter: { ...cards?.filters[0], controller: "mine", zone: "underTamers" },
              count,
              from: ["underTamers"],
            },
            destination,
            subject,
          })
        : undefined;
    },
  ],
  [
    new RegExp(
      `^(?:(?<upTo>up to )?${loose}|(?<all>all cards)) (?:from|in) this digimon's digivolution cards (?<destination>.+)$`,
    ),
    ({ cards, upTo, all, destination }, subject) => {
      const count = all ? "all" : getPrintedCount(cards);
      const target: Target | undefined =
        count === undefined
          ? undefined
          : {
              filter: { ...cards?.filters[0], controller: "mine", hostFilter: { isSelfRef: true } },
              count,
              ...(upTo && { upTo: true, minimum: 1 }),
              from: ["digivolutionCards"],
            };
      const cost = target && placeUnder({ target, destination, subject });
      if (cost?.host === "self") {
        return undefined;
      }
      return cost ?? (target && placeInSecurity({ target, destination }));
    },
  ],
];

const trashForms: readonly PrintedForm<Cost>[] = [
  [
    /^this (?:digimon )?card(?: from trash)? (?<destination>.+)$/,
    ({ destination }, subject) => {
      const cost = placeUnder({ target: { ...selfTarget, from: ["trash"] }, destination, subject });
      return cost?.host === "self" ? undefined : cost;
    },
  ],
];

const permanentForms: readonly PrintedForm<Cost>[] = [
  [
    /^(?:(?<owner>this .+?)'s top (?:stacked )?card|the top (?:stacked )?card of (?:(?<self>this digimon(?: with .+?)?)|(?:any|#) of your (?<cards>\{cards\}))) (?<destination>(?:as|at|on) .+)$/,
    ({ owner, self, cards, destination }, subject) => {
      const own = owner ?? self;
      const isOnOwnStack =
        cards && !subject?.sourceRef && destination?.text === "as that digimon's bottom digivolution card";
      const target = own
        ? readPaidSelf(own)
        : readPrintedTarget({ clause: cards && { ...cards, text: "# of your {cards}", values: [1] } });
      if (!target || !destination) {
        return undefined;
      }
      if (isOnOwnStack || atStackBottom.test(destination.text)) {
        return { kind: "placeOwnTopAtStackBottom", target };
      }
      const cost = placeInSecurity({ target, destination, isPermanent: true });
      return cost && { ...cost, detachPermanentTop: true };
    },
  ],
  [
    /^(?:(?<self>this (?:digimon|tamer))|(?<cards># (?:of (?:your opponent's|their|your) )?\{cards\})) (?<destination>.+)$/,
    ({ self, cards, destination }) => {
      const target = self ? selfTarget : readPrintedTarget({ clause: cards });
      return target && placeInSecurity({ target, destination, isPermanent: true });
    },
  ],
  [
    /^(?:this (?:digimon|tamer|card from the battle area)|(?<upTo>up to )?(?<cards># (?<owner>of your )?\{cards\})(?<colors> with different colors)?) (?<destination>.+)$/,
    ({ cards, upTo, colors, owner, destination }, subject) => {
      const target = cards ? readPrintedTarget({ clause: cards }) : selfTarget;
      const { excludeSelf, kind } = target?.filter ?? {};
      const cost = target && placeUnder({ target, destination, subject });
      if (!cost || cost.position === "choice" || (cards ? !owner && !excludeSelf : cost.host === "self")) {
        return undefined;
      }
      const isOther = cards && kind?.includes("Digimon") === true;
      const filter = {
        ...target.filter,
        ...(cards && { controller: "mine" as const }),
        ...(isOther && { excludeSelf: true }),
        ...(colors && { differentColors: true }),
      };
      return {
        ...cost,
        target: { ...target, filter, ...(upTo && { upTo: true }) },
        targetIsPermanent: true,
        shedOwnCards: true,
      };
    },
  ],
  [
    /^this card(?: from hand)? (?<destination>.+)$/,
    ({ destination }, subject) => {
      const cost = placeUnder({ target: { ...selfTarget, from: ["hand"] }, destination, subject });
      return cost?.host === "self" ? undefined : cost;
    },
  ],
  [
    new RegExp(
      String.raw`^this (?:digimon|tamer) and (?<first># \{cards\})(?: and (?<second># \{cards\}))? ${source} (?<destination>.+)$`,
    ),
    ({ first, second, source: zone, destination }, subject) => {
      const materials = [first, second].filter((cards) => cards !== undefined);
      const targets = materials.map((cards) => readLooseCards({ cards, zone }));
      const known = targets.filter((target) => target?.count === 1);
      const cost = placeUnder({ target: selfTarget, destination, subject });
      return typeof cost?.host === "object" && cost.position === "bottom" && known.length === targets.length
        ? {
            kind: "compound",
            costs: [
              { ...cost, host: "target", underFilter: cost.host.filter, targetIsPermanent: true },
              ...known.map((target) => ({
                ...cost,
                target,
                bindHostAs: undefined,
                host: { filter: { boundRef: costHost }, count: 1 },
              })),
            ],
            orderPlacedCards: true,
          }
        : undefined;
    },
  ],
];

export function readPlacedCost({ clause, subject, isInTrash }: Params): Cost | undefined {
  const placed = matchFoldedClause({ clause, pattern: /^placing (?<rest>.+)$/ })?.rest;
  const forms = [...looseForms, ...(isInTrash ? trashForms : permanentForms)];
  return placed && readFirstMatch({ clause: placed, forms, subject });
}

type LooseParams = { cards: FoldedClause | undefined; zone: FoldedClause | undefined };

function readLooseCards({ cards, zone }: LooseParams): Target | undefined {
  const count = getPrintedCount(cards);
  const [holder] = zone?.filters ?? [];
  return count === undefined || (holder && !isTamerFilter(holder))
    ? undefined
    : {
        filter: { ...cards?.filters[0], controller: "mine" },
        count,
        from: holder ? ["trash", "underTamers"] : getPrintedZones(zone?.text),
      };
}

function placeInSecurity({ target, destination, isPermanent = false }: SecurityParams): Cost | undefined {
  const printed = destination && matchFoldedClause({ clause: destination, pattern: inSecurity });
  if (!printed) {
    return undefined;
  }
  const owner = (printed.owner ?? printed.holder)?.text;
  const place = (printed.end ?? printed.place)?.text;
  const isRival = target.filter.controller === "opponent";
  const isRivalStack = owner === "their" || owner === "your opponent's";
  const isWrongStack = (owner === "your" && isRival) || (isRivalStack && !isRival);
  if (isWrongStack || (owner === "its owner's" && !isPermanent)) {
    return undefined;
  }
  return {
    kind: "place",
    target,
    destination: "security",
    position: securityPositions[place ?? ""] ?? "bottom",
    ...(isPermanent && { targetIsPermanent: true }),
    ...((printed.face ?? printed.front ?? printed.after)?.text === "up" && { faceDown: false }),
  };
}

function placeInBattleArea({ target, destination }: SecurityParams): Cost | undefined {
  return destination &&
    target.filter.kind?.join() === "Option" &&
    /^(?:in|into) (?:the|your) battle area$/.test(destination.text)
    ? { kind: "place", target, destination: "battleArea" }
    : undefined;
}

function placeUnder({ target, destination, subject }: HostParams): Cost | undefined {
  const isOnTrigger = subject?.sourceRef === "triggerSubject" && underTrigger.test(destination?.text ?? "");
  const host = isOnTrigger ? undefined : readPrintedHost(destination);
  const either = isOnTrigger || host ? undefined : readEitherHost(destination);
  const placed: Cost = { kind: "place", target, destination: "digivolutionStack", position: "bottom" };
  if (isOnTrigger) {
    return { ...placed, host: "triggerSource" };
  }
  if (either) {
    return { ...placed, ...either, bindHostAs: costHost };
  }
  if (!host) {
    return undefined;
  }
  const { underFilter, position, faceDown } = host;
  return {
    ...placed,
    position,
    ...(underFilter.isSelfRef === true
      ? { host: "self" as const }
      : { host: { filter: underFilter, count: 1 }, bindHostAs: costHost }),
    ...(faceDown && { faceDown: true }),
  };
}
