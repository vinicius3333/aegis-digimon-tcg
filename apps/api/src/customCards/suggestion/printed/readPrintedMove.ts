import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { deDigivolveForms } from "#api/customCards/suggestion/printed/deDigivolveForms";
import { effectActivationForms } from "#api/customCards/suggestion/printed/effectActivationForms";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { digiXrosZoneForms } from "#api/customCards/suggestion/printed/digiXrosZoneForms";
import { gameStateForms } from "#api/customCards/suggestion/printed/gameStateForms";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { orientationForms } from "#api/customCards/suggestion/printed/orientationForms";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfRestoreForms } from "#api/customCards/suggestion/printed/selfRestoreForms";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const cards = String.raw`(?<cards># (?:\{cards\}|cards?))`;
const subjectKinds: Readonly<Record<string, "Unsuspend" | "Suspend" | "Delete">> = {
  unsuspend: "Unsuspend",
  suspend: "Suspend",
  delete: "Delete",
};
const memoryLimit = 10;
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
    /^at the next end of your opponent's turn,(?<verb>return|delete) (?:it|that digimon)(?: to hand)?$/,
    ({ all, verb }, subject) => {
      const isReturn = verb?.text === "return";
      return subject?.filter.boundRef && isReturn === all?.text.endsWith(" to hand")
        ? {
            kind: "SubTrigger",
            event: "endOfTurn",
            turnScope: "opponentsTurn",
            once: true,
            on: subject,
            actions: [
              isReturn ? { kind: "Return", target: selfTarget, to: "hand" } : { kind: "Delete", target: selfTarget },
            ],
          }
        : undefined;
    },
  ],
  [
    /^(?:delete this digimon at the end of (?:the|this) turn|at the end of (?:the|this) turn,delete this digimon)$/,
    () => ({
      kind: "SubTrigger",
      event: "endOfTurn",
      once: true,
      actions: [{ kind: "Delete", target: selfTarget }],
    }),
  ],
  [
    /^at the end of (?:the|this) turn,return this digimon to hand$/,
    () => ({
      kind: "SubTrigger",
      event: "endOfTurn",
      once: true,
      actions: [{ kind: "Return", target: selfTarget, to: "hand" }],
    }),
  ],
  [
    /^at (?:the )?end of (?:the |this )?turn,lose # memory$/,
    ({ all }) => {
      const amount = getPrintedCount(all);
      return amount === undefined ? undefined : { kind: "GainMemory", amount: -amount, at: "endOfTurn" };
    },
  ],
  [
    new RegExp(
      `^change the (?:original|base) dp of (?:(?<target>${printedPatterns.target})|(?<any># \\{cards\\})) to (?<value>#) (?<duration>${printedPatterns.duration})$`,
    ),
    ({ target, any, value: printed, duration: lasting }, subject) => {
      const changed = readPrintedTarget({ clause: target ?? any, subject });
      const value = getPrintedCount(printed);
      const duration = readPrintedDuration({ clause: lasting });
      return changed && value !== undefined && duration
        ? {
            kind: "SetBaseDP",
            target: any ? { ...changed, filter: { ...changed.filter, controller: "any" } } : changed,
            value,
            duration,
          }
        : undefined;
    },
  ],
  [
    /^trash the top (?:(?<count>#) cards|card) of (?:(?<both>both players' decks)|(?<owner>your|your opponent's|their) deck)$/,
    ({ count, both, owner }) => {
      const amount = count ? getPrintedCount(count) : 1;
      if (amount === undefined) {
        return undefined;
      }
      return { kind: "TrashTopDeck", controller: both ? "both" : getPrintedOwner(owner?.text), amount };
    },
  ],
  [
    /^trash all (?:of the )?(?:digivolution )?cards (?:of|from|under|from under) (?<target>(?:#|all) of (?:your opponent's|their) \{cards\})$/,
    ({ target }) => {
      const affected = readPrintedTarget({ clause: target });
      return affected && { kind: "TrashDigivolution", target: affected, amount: "all" };
    },
  ],
  [
    /^(?:both|each) players? trash(?:es)? the top (?:(?<count>#) cards|card) of (?:the|their) decks?$/,
    ({ count }) => ({ kind: "TrashTopDeck", controller: "both", amount: getPrintedCount(count) ?? 1 }),
  ],
  [
    /^your opponent trashes the top (?:(?<count>#) cards|card) of (?:the|their) deck$/,
    ({ count }) => ({ kind: "TrashTopDeck", controller: "opponent", amount: getPrintedCount(count) ?? 1 }),
  ],
  [
    /^set (?:(?:your|the) memory|(?<implied>it)) to #(?: on your side)?$/,
    ({ all, implied }) => {
      const value = getPrintedCount(all);
      return value === undefined || (implied && value > memoryLimit) ? undefined : { kind: "SetMemory", value };
    },
  ],
  [
    /^trash (?:your hand|all (?:of the )?cards (?:in your|from) hand|all of your hand)$/,
    () => ({ kind: "Trash", target: { filter: { controller: "mine", zone: "hand" }, count: "all" } }),
  ],
  [
    /^(?:both|each) players? (?:draws? (?:# cards?(?: from their decks?)?|(?<single>the top card of (?:the|their) decks?))|<draw #>)$/,
    ({ all, single }) => {
      const amount = single ? 1 : getPrintedCount(all);
      return amount === undefined ? undefined : { kind: "Draw", controller: "both", amount };
    },
  ],
  [
    /^(?:(?<gain>gain # memory)|(?<draw><draw #>)) ?(?<count>for (?:each|every) .+)$/,
    ({ gain, draw, count }, subject) => scale({ gain, draw, count, subject }),
  ],
  [
    /^(?<count>for (?:each|every) [^,]+),(?:(?<gain>gain # memory)|(?<draw><draw #>))$/,
    ({ gain, draw, count }, subject) => scale({ gain, draw, count, subject }),
  ],
  [
    /^(?:to (?<given># of (?:your opponent's|their) \{cards\}),)?<de-digivolve (?<amount>#)> ?(?:(?:on )?(?<target>(?:(?:up to )?#|all) of (?:your opponent's|their) \{cards\}))? ?(?<count>for (?:each|every) .+)?$/,
    ({ given, amount: printed, target, count }) => {
      const amount = getPrintedCount(printed);
      const affected = readPrintedTarget({ clause: given ?? target });
      const scaling = count && readPrintedScaling(count);
      return amount === undefined || !affected || (given && target) || (count && !scaling)
        ? undefined
        : {
            kind: "DeDigivolve",
            target: { ...affected, ...(affected.upTo && { minimum: 1 }) },
            amount,
            ...(scaling && { scaling }),
          };
    },
  ],
  [
    /^trash (?:(?<owner>your opponent's|their|your) top (?<count># )?security cards?|(?:the top (?:(?<more>#) cards|card)|(?<from>#) cards? from the top) of (?<holder>your opponent's|their|your) security stack)$/,
    ({ owner, holder, count, more, from }) => ({
      kind: "SecurityManipulation",
      op: "trashTop",
      controller: (owner ?? holder)?.text === "your" ? "mine" : "opponent",
      amount: getPrintedCount(count ?? more ?? from) ?? 1,
    }),
  ],
  [
    /^(?:your opponent trashes|they trash) (?<count>#) cards? (?:in|from) (?:their )?hand$/,
    ({ count: printed }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, chooser: "opponent" };
    },
  ],
  [
    /^trash # cards? (?:in|from) their hand$/,
    ({ all }) => {
      const count = getPrintedCount(all);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, chooser: "opponent" };
    },
  ],
  [
    /^your opponent may trash (?<cards>#(?: \{cards\}| cards?)) (?:in|from) (?:their )?hand$/,
    ({ cards: printed }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : {
            kind: "Trash",
            target: { filter: { ...printed?.filters[0], controller: "opponent", zone: "hand" }, count },
            chooser: "opponent",
            optional: true,
          };
    },
  ],
  [
    /^your opponent may trash (?:the top card of their security stack|their top security card)$/,
    () => ({
      kind: "SecurityManipulation",
      op: "trashTop",
      controller: "opponent",
      optionalFor: "opponent",
      amount: 1,
    }),
  ],
  [
    /^trash #(?: random)? cards? (?:in|from) your opponent's hand(?: without looking| at random)?$/,
    ({ all }) => {
      const count = getPrintedCount(all);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, blind: true };
    },
  ],
  [
    /^trash (?:any (?<any>#)|the (?<end>top|bottom)(?: (?<count>#))?) digivolution cards? (?:of|from|under) (?<target>(?:#|all) of (?:your opponent's|their) \{cards\})$/,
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
    /^(?<un>un)?suspend (?<target>up to # (?:of (?:your|your opponent's|their) )?\{cards\}(?: (?:and\/)?or \{cards\})?)$/,
    ({ un, target }) => {
      const affected = readPrintedTarget({ clause: target });
      return affected && { kind: un ? "Unsuspend" : "Suspend", target: { ...affected, minimum: 1 } };
    },
  ],
  [
    /^(?<verb>suspend|delete) (?<first># of (?:your opponent's|their) \{cards\})(?:,| )or (?<second># of (?:your opponent's|their) \{cards\})$/,
    ({ verb, first, second }) => {
      const kind = subjectKinds[verb?.text ?? ""];
      const targets = [first, second].map((target) => readPrintedTarget({ clause: target }));
      const known = targets.filter((target) => target !== undefined);
      return kind && known.length === targets.length
        ? { kind: "Modal", choose: 1, options: known.map((target) => [{ kind, target }]) }
        : undefined;
    },
  ],
  [
    new RegExp(`^(?<target>${printedPatterns.target}) (?<choice>may )?(?<un>un)?suspends?$`),
    ({ target, choice, un }, subject) => {
      const affected = readPrintedTarget({ clause: target, subject });
      return affected && { kind: un ? "Unsuspend" : "Suspend", target: affected, ...(choice && { optional: true }) };
    },
  ],
  [
    new RegExp(
      `^(?<attacker>this digimon|# of your \\{cards\\}) (?:(?<choice>may )?battles? (?<target># of (?:your opponent's|their) \\{cards\\})|and (?<other># of (?:your opponent's|their) \\{cards\\}) (?<both>may )?battle)$`,
    ),
    ({ attacker: printed, target: led, other, choice, both }) => {
      const rival = led ?? other;
      const attacker = readPrintedTarget({ clause: printed });
      const target = readPrintedTarget({ clause: rival });
      return attacker?.count === 1 && target?.count === 1
        ? { kind: "Battle", attacker, target, ...((choice ?? both) && { optional: true }) }
        : undefined;
    },
  ],
  [
    /^(?:flip|turn) (?:your opponent's|their) top (?:face-down )?security card face[- ]up$/,
    () => ({ kind: "SecurityManipulation", op: "flipFaceUp", controller: "opponent" }),
  ],
  [
    /^<mind link> ?with (?<target># of your \{cards\})$/,
    ({ target: printed }) => {
      const target = readPrintedTarget({ clause: printed });
      return target?.count === 1 && target.filter.kind?.join() === "Digimon" ? { kind: "MindLink", target } : undefined;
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
            ...(held.count === "all" && !held.filter.boundRef && { whileMatchesTargetFilter: true }),
          }
        : undefined;
    },
  ],
];

const blitzForms: readonly PrintedForm<Action>[] = [
  [
    /^<blitz>$/,
    () => ({ kind: "GainKeyword", target: selfTarget, keyword: { keyword: "Blitz" }, duration: "forTheTurn" }),
  ],
];

const choosableForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^(?<verb>unsuspend|suspend|delete) (?<target>${printedPatterns.target})$`),
    ({ verb, target }, subject) => {
      const affected = readPrintedTarget({ clause: target, subject });
      const kind = verb && subjectKinds[verb.text];
      return affected && kind && { kind, target: affected };
    },
  ],
  [
    new RegExp(
      `^return (?<target>${printedPatterns.target}) to (?:(?<hand>hand)|the (?<end>top|bottom) of the deck|(?:its|their) owners?'s? deck)$`,
    ),
    ({ target, hand, end }, subject) => {
      const returned = readPrintedTarget({ clause: target, subject });
      const place = end?.text === "top" ? "deckTop" : "deckBottom";
      return returned && { kind: "Return", target: returned, to: hand ? "hand" : place };
    },
  ],
  [
    new RegExp(`^return ${cards} from trash to (?:hand|the (?<end>top|bottom) of (?:the|your) deck)$`),
    ({ cards: returned, end }) => {
      const count = getPrintedCount(returned);
      const place = end?.text === "top" ? "deckTop" : "deckBottom";
      return count === undefined
        ? undefined
        : {
            kind: "Return",
            target: { filter: { ...returned?.filters[0], zone: "trash", controller: "mine" }, count },
            from: ["trash"],
            to: end ? place : "hand",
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
  ...selfRestoreForms,
  ...gameStateForms,
  ...orientationForms,
  ...digiXrosZoneForms,
  ...effectActivationForms,
];

const activateMainForms: readonly PrintedForm<Action>[] = [
  [/^activate (?:this card's|its) \[main\] effects?$/, () => ({ kind: "ActivateMain" })],
];

const resolvingForms: readonly PrintedForm<Action>[] = [
  [/^play this card without paying the cost$/, () => ({ kind: "PlayWithoutCost", target: selfTarget, payCost: false })],
  ...activateMainForms,
];

const mainForms: readonly PrintedForm<Action>[] = [
  [new RegExp(`^place this card in (?:the|your|its owner's) battle area$`), () => ({ kind: "PlaceInBattleAreaSelf" })],
];

const addToHandForms: readonly PrintedForm<Action>[] = [
  [new RegExp(`^(?:add|return) this card to hand$`), () => ({ kind: "AddToHandSelf" })],
];

const trashForms: readonly PrintedForm<Action>[] = [
  ...activateMainForms,
  [
    /^return this card to the (?<end>top|bottom) of the deck$/,
    ({ end }) => ({
      kind: "Return",
      target: selfTarget,
      to: end?.text === "top" ? "deckTop" : "deckBottom",
      from: ["trash"],
    }),
  ],
  [
    /^play this card (?:from trash )?(?<suspended>suspended )?(?:without paying the cost|with the cost reduced by (?<reduction>#))$/,
    ({ suspended, reduction }) => ({
      kind: "PlayWithoutCost",
      target: selfTarget,
      from: ["trash"],
      payCost: reduction !== undefined,
      ...(reduction && { reduceCostBy: getPrintedCount(reduction) }),
      ...(suspended && { suspended: true }),
    }),
  ],
  [
    /^<save>$/,
    () => ({
      kind: "PlaceUnder",
      target: selfTarget,
      underFilter: { controller: "mine", kind: ["Tamer"], excludeToken: true },
      position: "bottom",
      optional: true,
    }),
  ],
];

const placeForms: Readonly<Record<CardPlace, readonly PrintedForm<Action>[]>> = {
  [CardPlace.HAND.value]: [],
  [CardPlace.MAIN.value]: mainForms,
  [CardPlace.RESOLVING.value]: [...resolvingForms, ...mainForms, ...addToHandForms],
  [CardPlace.SECURITY.value]: [],
  [CardPlace.TRASH.value]: [...addToHandForms, ...trashForms],
};

export function readPrintedMove({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  const chosen = matchFoldedClause({ clause, pattern: /^you may (?<move>.+)$/ })?.move;
  const action = readFirstMatch({
    clause: chosen ?? clause,
    forms: [
      ...(chosen ? [] : [...forms, ...deDigivolveForms]),
      ...choosableForms,
      ...(cardPlace ? placeForms[cardPlace] : blitzForms),
    ],
    subject,
  });
  return action && chosen ? ({ ...action, optional: true } as Action) : action;
}

type ScaleParams = Record<"gain" | "draw" | "count", FoldedClause | undefined> & { subject?: Target };

function scale({ gain, draw, count, subject }: ScaleParams): Action | undefined {
  const amount = getPrintedCount(gain ?? draw);
  const boundRef = count?.text === "for each of that digimon's digivolution cards" && subject?.fromSelectionRef;
  const scaling: Scaling | undefined = boundRef
    ? { per: 1, unit: "digivolutionCardsOfFiltered", filter: { boundRef } }
    : count && readPrintedScaling(count);
  if (amount === undefined || !scaling) {
    return undefined;
  }
  return gain ? { kind: "GainMemory", amount, scaling } : { kind: "Draw", controller: "mine", amount, scaling };
}
