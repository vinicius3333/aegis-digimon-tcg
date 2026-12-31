import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const cards = String.raw`(?<cards># (?:\{cards\}|cards?))`;
const effectTypes: Readonly<Record<string, Extract<Action, { kind: "ActivateEffect" }>["effectType"]>> = {
  "when digivolving": "WhenDigivolving",
  "on play": "OnPlay",
  "when attacking": "WhenAttacking",
};
const subjectKinds: Readonly<Record<string, "Unsuspend" | "Suspend" | "Delete">> = {
  unsuspend: "Unsuspend",
  suspend: "Suspend",
  delete: "Delete",
};
const phase = "(?:your opponent's|their) next unsuspend phase";

const forms: readonly PrintedForm<Action>[] = [
  [
    /^(?<opponent>your opponent )?loses? # memory$/,
    ({ opponent, all }) => {
      const amount = getPrintedCount(all);
      if (amount === undefined) {
        return undefined;
      }
      return { kind: "GainMemory", amount: opponent ? amount : -amount };
    },
  ],
  [
    /^trash the top (?:(?<count>#) cards|card) of (?:(?<both>both players' decks)|(?<owner>your|your opponent's) deck)$/,
    ({ count, both, owner }) => {
      const amount = count ? getPrintedCount(count) : 1;
      if (amount === undefined) {
        return undefined;
      }
      return { kind: "TrashTopDeck", controller: both ? "both" : getPrintedOwner(owner?.text), amount };
    },
  ],
  [
    /^trash all (?:of the )?(?:digivolution )?cards (?:of|from|under|from under) (?<target># of your opponent's \{cards\})$/,
    ({ target }) => {
      const affected = readPrintedTarget({ clause: target });
      return affected && { kind: "TrashDigivolution", target: affected, amount: "all" };
    },
  ],
  [
    /^your opponent trashes the top (?:(?<count>#) cards|card) of (?:the|their) deck$/,
    ({ count }) => ({ kind: "TrashTopDeck", controller: "opponent", amount: getPrintedCount(count) ?? 1 }),
  ],
  [
    /^set (?:your|the) memory to #$/,
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "SetMemory", value };
    },
  ],
  [
    /^trash (?:your hand|all (?:of the )?cards (?:in your|from) hand|all of your hand)$/,
    () => ({ kind: "Trash", target: { filter: { controller: "mine", zone: "hand" }, count: "all" } }),
  ],
  [
    /^(?:both|each) players? draws? # cards?(?: from their decks?)?$/,
    ({ all }) => {
      const amount = getPrintedCount(all);
      return amount === undefined ? undefined : { kind: "Draw", controller: "both", amount };
    },
  ],
  [
    /^(?:(?<gain>gain # memory)|(?<draw><draw #>)) ?(?<count>for (?:each|every) .+)$/,
    ({ gain, draw, count }) => scale({ gain, draw, count }),
  ],
  [
    /^(?<count>for (?:each|every) [^,]+),(?:(?<gain>gain # memory)|(?<draw><draw #>))$/,
    ({ gain, draw, count }) => scale({ gain, draw, count }),
  ],
  [
    /^<de-digivolve (?<amount>#)> ?(?<target>all of your opponent's \{cards\})$/,
    ({ amount: printed, target }) => {
      const amount = getPrintedCount(printed);
      const affected = readPrintedTarget({ clause: target });
      return amount === undefined || !affected ? undefined : { kind: "DeDigivolve", target: affected, amount };
    },
  ],
  [
    /^trash (?:(?<owner>your opponent's|their|your) top (?<count># )?security cards?|the top (?:(?<more>#) cards|card) of (?<holder>your opponent's|their|your) security stack)$/,
    ({ owner, holder, count, more }) => ({
      kind: "SecurityManipulation",
      op: "trashTop",
      controller: (owner ?? holder)?.text === "your" ? "mine" : "opponent",
      amount: getPrintedCount(count ?? more) ?? 1,
    }),
  ],
  [
    /^your opponent trashes (?<count>#) cards? (?:in|from) (?:their )?hand$/,
    ({ count: printed }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, chooser: "opponent" };
    },
  ],
  [
    /^trash (?:#(?<random> random)? cards? (?:in|from) your opponent's hand(?<blind> without looking| at random)?)$/,
    ({ all, random, blind }) => {
      const count = getPrintedCount(all);
      return count === undefined || (!random && !blind)
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, blind: true };
    },
  ],
  [
    /^trash (?:any (?<any>#)|the (?<end>top|bottom)(?: (?<count>#))?) digivolution cards? (?:of|from|under) (?<target>(?:#|all) of your opponent's \{cards\})$/,
    ({ any, end, count, target }) => {
      const amount = any || count ? getPrintedCount(any ?? count) : 1;
      const affected = readPrintedTarget({ clause: target });
      return amount === undefined || !affected || (any && affected.count === "all")
        ? undefined
        : {
            kind: "TrashDigivolution",
            target: affected,
            amount,
            ...(end ? { fromTop: end.text === "top" } : { choose: true }),
          };
    },
  ],
  [
    /^suspend (?<target>up to # of your opponent's \{cards\})$/,
    ({ target }) => {
      const affected = readPrintedTarget({ clause: target });
      return affected && { kind: "Suspend", target: { ...affected, minimum: 1 } };
    },
  ],
  [
    /^(?<verb>unsuspend|suspend|delete) (?<target>it|that digimon|that tamer)$/,
    ({ verb, target }, subject) => {
      const affected = readPrintedTarget({ clause: target, subject });
      const kind = verb && subjectKinds[verb.text];
      return affected && kind && { kind, target: affected };
    },
  ],
  [
    new RegExp(
      `^(?<target>${printedPatterns.target}) may attack(?<player> a player| your opponent)?(?<ready> without suspending)?$`,
    ),
    ({ target, player, ready }, subject) => {
      const attacker = readPrintedTarget({ clause: target, subject });
      return attacker && isSingle(attacker)
        ? {
            kind: "Attack",
            target: attacker,
            withoutSuspending: ready !== undefined,
            ...(player && { attackTargetScope: "player" }),
            optional: true,
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^(?:(?:during|in) ${phase},(?<led>${printedPatterns.target}) can't unsuspend|(?<target>${printedPatterns.target}) can't unsuspend (?:during|in) ${phase})$`,
    ),
    ({ led, target }, subject) => {
      const held = readPrintedTarget({ clause: led ?? target, subject });
      const isRival = held?.sameTarget || held?.filter.controller === "opponent";
      return held && isRival
        ? {
            kind: "Restrict",
            target: held,
            restriction: "unsuspendDuringOwnUnsuspendPhase",
            duration: "untilOpponentNextUnsuspendPhase",
            ...(held.count === "all" && { whileMatchesTargetFilter: true }),
          }
        : undefined;
    },
  ],
];

const choosableForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^return ${cards} from trash to hand$`),
    ({ cards: returned }) => {
      const count = getPrintedCount(returned);
      return count === undefined
        ? undefined
        : {
            kind: "Return",
            target: { filter: { ...returned?.filters[0], zone: "trash", controller: "mine" }, count },
            from: ["trash"],
            to: "hand",
          };
    },
  ],
  [
    new RegExp(`^add your (?<end>top|bottom) security card to hand$`),
    ({ end }) => ({
      kind: "SecurityManipulation",
      op: "toHand",
      controller: "mine",
      amount: 1,
      toTop: end?.text === "top",
    }),
  ],
  [
    new RegExp(
      `^place (?<target># of your opponent's \\{cards\\}) (?:(?:at|on) the (?<end>top|bottom) of (?:their|your opponent's) security stack|as (?:their|your opponent's|the) (?<place>top|bottom) security card)$`,
    ),
    ({ target, end, place }) => {
      const source = readPrintedTarget({ clause: target });
      return source?.count === 1
        ? {
            kind: "SecurityManipulation",
            op: "placeAsSecurity",
            controller: "opponent",
            source,
            toTop: (end ?? place)?.text === "top",
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^place (?<target># of your opponent's \\{cards\\}) (?:as this digimon's bottom digivolution card|under this digimon(?: as its bottom digivolution card)?)$`,
    ),
    ({ target }) => {
      const placed = readPrintedTarget({ clause: target });
      return placed?.count === 1
        ? {
            kind: "PlaceUnder",
            target: placed,
            targetIsPermanent: true,
            underFilter: { isSelfRef: true },
            position: "bottom",
            shedOwnCards: true,
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^place ${cards} from hand (?:(?:at|on) the (?<end>top|bottom) of your security stack|as your (?<place>top|bottom) security card)$`,
    ),
    ({ cards: placed, end, place }) => {
      const count = getPrintedCount(placed);
      return count === undefined
        ? undefined
        : {
            kind: "SecurityManipulation",
            op: "placeAsSecurity",
            controller: "mine",
            source: { filter: { ...placed?.filters[0], controller: "mine" }, count },
            from: ["hand"],
            toTop: (end ?? place)?.text === "top",
          };
    },
  ],
  [
    new RegExp(
      `^place ${cards} from (?<source>hand|trash) (?:as this digimon's bottom digivolution card|under (?:(?<self>this digimon)|# of your (?<host>\\{cards\\})(?: as its bottom digivolution card)?))$`,
    ),
    ({ all, cards: placed, source, host }) => {
      const count = getPrintedCount(placed);
      const [under] = host?.filters ?? [];
      const zone = source?.text === "hand" ? "hand" : "trash";
      if (count === undefined || (host && (all?.values[1] !== 1 || !under || !isFieldFilter(under)))) {
        return undefined;
      }
      return {
        kind: "PlaceUnder",
        target: { filter: { ...placed?.filters[0], zone, controller: "mine" }, count, from: [zone] },
        underFilter: under ? { ...under, controller: "mine" } : { isSelfRef: true },
        position: "bottom",
      };
    },
  ],
  [
    /^activate # of this digimon's \[(?<timing>when digivolving|on play|when attacking)\] effects$/,
    ({ all, timing }) => {
      const effectType = timing && effectTypes[timing.text];
      return all?.values[0] === 1 && effectType
        ? { kind: "ActivateEffect", target: selfTarget, effectType }
        : undefined;
    },
  ],
];

const resolvingForms: readonly PrintedForm<Action>[] = [
  [/^activate this card's \[main\] effects?$/, () => ({ kind: "ActivateMain" })],
  [new RegExp(`^place this card in (?:the|your|its owner's) battle area$`), () => ({ kind: "PlaceInBattleAreaSelf" })],
];

const addToHandForms: readonly PrintedForm<Action>[] = [
  [new RegExp(`^(?:add|return) this card to hand$`), () => ({ kind: "AddToHandSelf" })],
];

const trashForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^play this card (?:from trash )?without paying the cost$`),
    () => ({
      kind: "PlayWithoutCost",
      target: selfTarget,
      from: ["trash"],
      payCost: false,
    }),
  ],
  [
    new RegExp(
      `^place this card (?:(?:at|on) the (?<end>top|bottom) of your security stack|as your (?<place>top|bottom) security card)$`,
    ),
    ({ end, place }) => ({
      kind: "SecurityManipulation",
      op: "placeAsSecurity",
      controller: "mine",
      toTop: (end ?? place)?.text === "top",
    }),
  ],
  [
    new RegExp(`^place this card under (?<host># of your \\{cards\\})(?: as its bottom digivolution card)?$`),
    ({ host }) => {
      const under = readPrintedTarget({ clause: host });
      return under?.count === 1
        ? {
            kind: "PlaceUnder",
            target: selfTarget,
            underFilter: under.filter,
            position: "bottom",
          }
        : undefined;
    },
  ],
];

const placeForms: Readonly<Record<CardPlace, readonly PrintedForm<Action>[]>> = {
  [CardPlace.RESOLVING.value]: [...resolvingForms, ...addToHandForms],
  [CardPlace.TRASH.value]: [...addToHandForms, ...trashForms],
};

export function readPrintedMove({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  const chosen = matchFoldedClause({ clause, pattern: /^you may (?<move>.+)$/ })?.move;
  const action = readFirstMatch({
    clause: chosen ?? clause,
    forms: [...(chosen ? [] : forms), ...choosableForms, ...(cardPlace ? placeForms[cardPlace] : [])],
    subject,
  });
  return action && chosen ? ({ ...action, optional: true } as Action) : action;
}

type ScaleParams = Record<"gain" | "draw" | "count", FoldedClause | undefined>;

function scale({ gain, draw, count }: ScaleParams): Action | undefined {
  const amount = getPrintedCount(gain ?? draw);
  const scaling = count && readPrintedScaling(count);
  if (amount === undefined || !scaling) {
    return undefined;
  }
  return gain ? { kind: "GainMemory", amount, scaling } : { kind: "Draw", controller: "mine", amount, scaling };
}

function isSingle({ count, filter }: Target): boolean {
  return count === 1 && filter.controller !== "opponent" && filter.controller !== "any";
}
