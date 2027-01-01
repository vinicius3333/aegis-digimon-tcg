import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readChosenAction } from "#api/customCards/suggestion/printed/readChosenAction";
import type { PrintedGroups } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readLooseCards } from "#api/customCards/suggestion/printed/readLooseCards";
import { type PrintedHost, readPrintedHost } from "#api/customCards/suggestion/printed/readPrintedHost";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { testedTarget } from "#api/customCards/suggestion/printed/testedTarget";

const cardSource = String.raw`(?:hand(?:,| )or (?:from )?under (?:(?:one|any|#) of )?your (?<tamers>\{cards\})|(?<stack>(?:this digimon's|its) digivolution cards)|(?<zone>hand or trash|trash or hand|hand|trash))`;
const placed = new RegExp(
  `^place (?:(?<card>this card)|(?<seat>this (?:digimon|tamer))|(?<permanent>(?:up to )?# of (?<owner>your opponent's|their|your) \\{cards\\})|(?<cards>${printedPatterns.looseCards}) from ${cardSource})(?:,| )(?<destination>.+?)(?<order> in any order)?$`,
);
const eitherHost = /^(?<first>.+?) or (?<second>(?:under|as) .+)$/;
const subjectHost =
  /^(?<face>face down )?(?:(?:as (?:that|(?:any|one) of those) digimon's|as the) (?<end>top|bottom) digivolution cards?(?<owned> of (?:that|(?:any|one) of those) digimon)?|under (?:that|(?:any|one|#) of those) digimon(?: as its (?<place>top|bottom) digivolution cards?)?)$/;
const boundHost =
  /^(?<face>face down )?(?:as (?:its|(?:that|the played) (?:digimon|\{cards\})'s) (?<end>top|bottom) digivolution cards?|under (?:that|the played) (?:digimon|tamer|\{cards\})(?: as its (?<place>top|bottom) digivolution cards?)?)$/;
const rivalHost =
  /^(?:as (?:any|one|#) of (?:your opponent's|their) (?<hosted>\{cards\})'s bottom digivolution cards?|under (?:(?:any|one|another|#) of (?:your opponent's|their)|an opponent's) (?<covered>\{cards\})(?: as its bottom digivolution cards?)?)$/;

type Source = { target: Target; from?: ZoneRef[]; owner: "mine" | "opponent"; isSelf: boolean; isPermanent: boolean };

export function readPrintedPlacement({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  return readChosenAction({
    clause,
    read: (chosen) => {
      const printed = matchFoldedClause({ clause: chosen, pattern: placed });
      const source = printed && !(printed.card && !cardPlace) ? readSource(printed) : undefined;
      const host = source && readHost({ clause: printed?.destination, subject, owner: source.owner });
      const placement =
        source && host
          ? placeUnderHost({ source, host })
          : source && placeUnderTested({ source, clause: printed?.destination, subject });
      return placement && printed?.order ? { ...placement, order: "any" } : placement;
    },
  });
}

function readSource({ card, seat, permanent, owner, cards, tamers, stack, zone }: PrintedGroups): Source | undefined {
  if (card || seat) {
    return { target: selfTarget, owner: "mine", isSelf: true, isPermanent: seat !== undefined };
  }
  if (permanent) {
    const target = readPrintedTarget({ clause: permanent });
    const isRival = owner?.text !== "your";
    return typeof target?.count === "number"
      ? { target, owner: isRival ? "opponent" : "mine", isSelf: false, isPermanent: true }
      : undefined;
  }
  if (tamers && tamers.filters[0]?.kind?.join() !== "Tamer") {
    return undefined;
  }
  const place: Filter = { controller: "mine", ...(stack && { hostFilter: { isSelfRef: true } }) };
  const target = readLooseCards({ clause: cards, place });
  return (
    target && {
      target,
      from: getSourceZones({ tamers, stack, zone }),
      owner: "mine",
      isSelf: false,
      isPermanent: false,
    }
  );
}

function getSourceZones({ tamers, stack, zone }: PrintedGroups): ZoneRef[] {
  if (tamers) {
    return ["hand", "underTamers"];
  }
  return stack ? ["digivolutionCards"] : getPrintedZones(zone?.text);
}

type HostParams = { clause: FoldedClause | undefined; subject?: Target; owner: Source["owner"] };

function readHost({ clause, subject, owner }: HostParams): PrintedHost | undefined {
  const either = clause && matchFoldedClause({ clause, pattern: eitherHost });
  if (either) {
    const hosts = [either.first, either.second].map((host) => readHost({ clause: host, subject, owner }));
    const [first, second] = hosts;
    return first && second && first.position === second.position && first.faceDown === second.faceDown
      ? { ...first, underFilter: joinHosts(first.underFilter, second.underFilter) }
      : undefined;
  }
  const rival = clause && matchFoldedClause({ clause, pattern: rivalHost });
  const [filter] = (rival?.hosted ?? rival?.covered)?.filters ?? [];
  if (rival) {
    return owner === "opponent" && filter && isFieldFilter(filter)
      ? { underFilter: { ...filter, controller: "opponent" }, position: "bottom", faceDown: false }
      : undefined;
  }
  const bound =
    clause && subject?.count === 1 && subject.filter.boundRef
      ? matchFoldedClause({ clause, pattern: boundHost })
      : undefined;
  if (bound) {
    return {
      underFilter: { controller: "mine", boundRef: subject?.filter.boundRef },
      position: (bound.end ?? bound.place)?.text === "top" ? "top" : "bottom",
      faceDown: bound.face !== undefined,
    };
  }
  const about = clause && matchFoldedClause({ clause, pattern: subjectHost });
  if (!about) {
    return readPrintedHost(clause);
  }
  const end = (about.end ?? about.place)?.text;
  const isUnnamed = clause?.text.includes("as the ") && !about.owned;
  return subject?.sourceRef === "triggerSubject" && !isUnnamed
    ? {
        underFilter: { isTriggerSource: true },
        position: end === "top" ? "top" : "bottom",
        faceDown: about.face !== undefined,
      }
    : undefined;
}

type TestedParams = { source: Source; clause: FoldedClause | undefined; subject?: Target };

function placeUnderTested({ source, clause, subject }: TestedParams): PlaceUnder | undefined {
  const about = clause && matchFoldedClause({ clause, pattern: subjectHost });
  const isNamed = about && !(clause.text.includes("as the ") && !about.owned) && !/\bthose\b/.test(clause.text);
  if (!isNamed || !subject?.sameTarget || subject.count !== 1 || source.isPermanent || source.owner !== "mine") {
    return undefined;
  }
  const end = (about.end ?? about.place)?.text;
  const placement = placeUnderHost({
    source,
    host: { underFilter: {}, position: end === "top" ? "top" : "bottom", faceDown: about.face !== undefined },
  });
  if (!placement) {
    return undefined;
  }
  const { underFilter: _, ...others } = placement;
  return { ...others, underSelectionRef: testedTarget };
}

function joinHosts(...hosts: readonly Filter[]): Filter {
  const [first] = hosts;
  return {
    controller: first?.controller ?? "mine",
    or: hosts.map(({ controller: _, ...host }) => host),
  };
}

type PlaceUnder = Extract<Action, { kind: "PlaceUnder" }>;
type PlaceParams = { source: Source; host: PrintedHost };

function placeUnderHost({ source, host }: PlaceParams): PlaceUnder | undefined {
  const { target, from, isSelf, isPermanent, owner } = source;
  const isOwnHost = host.underFilter.isSelfRef === true;
  const isRivalHost = host.underFilter.controller === "opponent";
  const isMany = isPermanent && target.count !== 1;
  if ((isSelf && isOwnHost) || (isMany && !isOwnHost) || (owner === "opponent" && !isOwnHost && !isRivalHost)) {
    return undefined;
  }
  const [zone, otherZone] = from ?? [];
  const { excludeSelf: _, ...anyHost } = host.underFilter;
  return {
    kind: "PlaceUnder",
    target: from ? { ...target, filter: { ...target.filter, ...(!otherZone && { zone }) }, from } : target,
    ...(isPermanent && { targetIsPermanent: true, shedOwnCards: true }),
    underFilter: isPermanent && !isSelf ? anyHost : host.underFilter,
    position: host.position,
    ...(host.faceDown && { faceDown: true }),
  };
}
