import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readChosenAction } from "#api/customCards/suggestion/printed/readChosenAction";
import type { PrintedGroups } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readLooseCards } from "#api/customCards/suggestion/printed/readLooseCards";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const loose = `(?<loose>${printedPatterns.looseCards}) from (?<zone>hand or trash|trash or hand|hand|trash|(?:hand or )?(?:this digimon|your \\{cards\\})'s digivolution cards)`;
const seated = String.raw`(?<top>the top (?:stacked )?card of )?(?:(?<seat>this (?:digimon|tamer))(?<detached>'s top stacked card)?|(?<those># of those digimon)|(?<permanents>(?:#|any|one|all)(?: of)?(?: (?<owner>your opponent's|their|your))? \{cards\}))`;
const end = "(?<end>top or bottom|top|bottom)";
const stack =
  "(?:at|on) (?:the )?(?<stackEnd>top or bottom|top|bottom) of (?<stack>your opponent's|their|your|the|its owner's|their owners') security stacks?";
const placement = new RegExp(
  `^place (?:(?<card>this card)|${loose}|${seated})(?: face[ -](?<face>up|down))? (?:${stack}|as (?<holder>your opponent's|their|your|the) ${end} security cards?)(?: face[ -](?<faceAfter>up|down))?(?: in any order)?$`,
);
const rivalPlacement =
  /^(?:they place|your opponent places) # cards? from their hand as (?:the|their) (?<end>top|bottom) security card$/;

const stackOperations: Readonly<Record<string, "addBottom" | "addTop" | "addTopOrBottom">> = {
  bottom: "addBottom",
  top: "addTop",
  "top or bottom": "addTopOrBottom",
};

type SourceParams = { printed: PrintedGroups; subject: Target | undefined };
type Source = { target?: Target; owner: "any" | "mine" | "opponent" };

export function readSecurityPlacement({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  return (
    readRivalPlacement(clause) ??
    readChosenAction({ clause, read: (chosen) => readPlacement({ clause: chosen, subject, cardPlace }) })
  );
}

function readPlacement({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: placement });
  const isUnplaced = printed?.card && (!cardPlace || cardPlace === CardPlace.SECURITY.value);
  const source = printed && !isUnplaced ? readSource({ printed, subject }) : undefined;
  if (!printed || !source) {
    return undefined;
  }
  const holder = (printed.stack ?? printed.holder)?.text ?? "";
  const isOwnerNamed = /owner/.test(holder) || holder === "the" || printed.those !== undefined;
  const stackOwner = /owner/.test(holder) || holder === "the" ? source.owner : getPrintedOwner(holder);
  if (stackOwner !== source.owner || (source.owner === "any" && !isOwnerNamed)) {
    return undefined;
  }
  const place = (printed.stackEnd ?? printed.end)?.text;
  const isFaceUp = (printed.face ?? printed.faceAfter)?.text === "up";
  if (source.target && getStackPlace(printed.zone)) {
    const op = stackOperations[place ?? ""];
    return (
      op && {
        kind: "SecurityManipulation",
        op,
        controller: "mine",
        source: source.target,
        ...(isFaceUp && { faceUp: true }),
      }
    );
  }
  return {
    kind: "SecurityManipulation",
    op: "placeAsSecurity",
    controller: source.owner === "opponent" ? "opponent" : "mine",
    ...(source.target && { source: source.target }),
    ...(printed.zone && { from: getPrintedZones(printed.zone.text) }),
    ...(source.owner === "any" && { ownerSecurity: true }),
    ...(place === "top or bottom" ? { position: "choice" } : { toTop: place === "top" }),
    ...(isFaceUp && { faceUp: true }),
    ...((printed.top ?? printed.detached) && { detachPermanentTop: true }),
  };
}

function readSource({ printed, subject }: SourceParams): Source | undefined {
  const { card, loose: cards, seat, those, permanents, owner: printedOwner } = printed;
  if (card) {
    return { owner: "mine" };
  }
  if (those) {
    const isTriggered = subject?.sourceRef === "triggerSubject" && those.values[0] === 1;
    return isTriggered ? { target: subject, owner: "any" } : undefined;
  }
  if (seat) {
    return { target: selfTarget, owner: "mine" };
  }
  if (cards) {
    const target = readLooseCards({ clause: cards, place: { controller: "mine", ...getStackPlace(printed.zone) } });
    return target && { target, owner: "mine" };
  }
  const [filter] = permanents?.filters ?? [];
  const count = getPermanentCount(permanents);
  if (count === undefined || !filter || !isFieldFilter(filter)) {
    return undefined;
  }
  const owner = getPrintedOwner(printedOwner?.text);
  return { target: { filter: { ...filter, controller: owner }, count }, owner };
}

function getStackPlace(zone: FoldedClause | undefined): Filter | undefined {
  if (!zone?.text.endsWith("digivolution cards")) {
    return undefined;
  }
  return {
    zone: zone.text.startsWith("hand") ? ["hand", "digivolutionCards"] : "digivolutionCards",
    hostFilter: zone.filters[0] ?? { isSelfRef: true },
  };
}

function getPermanentCount(permanents: FoldedClause | undefined): Target["count"] | undefined {
  if (permanents?.text.startsWith("#")) {
    return getPrintedCount(permanents);
  }
  return permanents?.text.startsWith("all") ? "all" : 1;
}

function readRivalPlacement(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: rivalPlacement });
  const amount = getPrintedCount(printed?.all);
  return printed && amount !== undefined
    ? {
        kind: "SecurityManipulation",
        op: printed.end?.text === "top" ? "addTop" : "addBottom",
        controller: "opponent",
        amount,
        source: "hand",
      }
    : undefined;
}
