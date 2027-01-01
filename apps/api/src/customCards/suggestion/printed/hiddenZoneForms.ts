import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { eggDeckForms } from "#api/customCards/suggestion/printed/eggDeckForms";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { lastHiddenZoneForms } from "#api/customCards/suggestion/printed/lastHiddenZoneForms";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readLooseCards } from "#api/customCards/suggestion/printed/readLooseCards";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const wholeStack = 99;
const then = String.raw`(?:,and | and |\.(?:then,|if you do,)?)`;

export const hiddenZoneForms: readonly PrintedForm<Action>[] = [
  [
    /^reveal all (?:of )?your opponent's security cards(?:,? ?and |,|\.(?:then,)?)place (?<count>#) cards? (?:among|of) them on top of (?:your opponent's|their) deck\.(?:then,)?shuffle the rest and return them to (?:the|their|your opponent's) security stack$/,
    ({ count }) =>
      getPrintedCount(count) === 1
        ? { kind: "SecurityManipulation", op: "revealAllChooseToDeckTopShuffleRest", controller: "opponent" }
        : undefined,
  ],
  [
    /^place the used (?<cards>\{cards\}) (?:on top of|at the top of) your security stack(?: face[ -]down)?$/,
    ({ cards }) =>
      cards?.filters[0]?.kind?.join() === "Option"
        ? {
            kind: "SecurityManipulation",
            op: "placeAsSecurity",
            controller: "mine",
            source: "lastOptionUsed",
            from: ["trash"],
            toTop: true,
            faceUp: false,
            condition: { kind: "ifThisEffectUsed" },
          }
        : undefined,
  ],
  [
    /^(?:look at|search) your security stack$/,
    () => ({
      kind: "Search",
      controller: "mine",
      searchZone: "security",
      filter: { zone: "security", controller: "mine" },
      count: "all",
      to: "revealed",
    }),
  ],
  [
    /^(?:shuffle (?<owner>your|your opponent's) security stack|your opponent shuffles their security stack)$/,
    ({ owner }) => ({
      kind: "SecurityManipulation",
      op: "shuffle",
      controller: owner?.text === "your" ? "mine" : "opponent",
    }),
  ],
  [
    new RegExp(
      `^choose (?<count>#) cards? (?:in|from) your opponent's hand without looking${then}trash (?:it|them|that card|those cards)$`,
    ),
    ({ count: printed }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, blind: true };
    },
  ],
  [
    /^(?:your opponent|they) (?:trash|trashes|discards?) (?<count>#) (?:cards? (?:(?:in|from) their hand )?at random|random cards?)(?: (?:in|from) their hand)?$/,
    ({ count: printed }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, blind: true };
    },
  ],
  [
    new RegExp(
      `^return (?<cards>${printedPatterns.looseCards}) from hand to the (?<end>top|bottom) of (?:the|your) deck(?<order> in any order)?$`,
    ),
    ({ cards, end, order }) => {
      const target = readLooseCards({ clause: cards, place: { controller: "mine", zone: "hand" } });
      return (
        target && {
          kind: "Return",
          target,
          to: end?.text === "top" ? "deckTop" : "deckBottom",
          ...(order && { order: "any" }),
        }
      );
    },
  ],
  [
    /^return all (?:of the )?(?:(?<cards>\{cards\})|cards) (?:from|in) both players' trash(?:es)? to the (?<end>top|bottom) of (?:the|their|their owners') decks?$/,
    ({ cards, end }) => ({
      kind: "Return",
      target: { filter: { ...cards?.filters[0], controller: "any", zone: "trash" }, count: "all" },
      to: end?.text === "top" ? "deckTop" : "deckBottom",
    }),
  ],
  [
    /^place the top (?:(?<count>#) cards|card) of (?:the|your) deck (?:face[ -]down )?(?:(?:at|on) the bottom of your security stack|as (?:your|the) bottom security cards?)(?: face[ -]down)?$/,
    ({ count }) => ({
      kind: "SecurityManipulation",
      op: "placeFromDeck",
      controller: "mine",
      source: "deck",
      amount: getPrintedCount(count) ?? 1,
      toTop: false,
    }),
  ],
  [
    /^(?:your opponent trashes|they trash) cards (?:in|from) their hand (?:until|so that) they have # (?:cards )?left$/,
    ({ all }) => {
      const untilHandSize = getPrintedCount(all);
      return untilHandSize === undefined
        ? undefined
        : {
            kind: "Trash",
            target: { filter: { controller: "opponent", zone: "hand" }, count: 1, untilHandSize },
            chooser: "opponent",
          };
    },
  ],
  [
    new RegExp(
      `^reveal (?<cards>${printedPatterns.looseCards}) from hand${then}place (?:it|them) (?:on top|at the top|(?<bottom>at the bottom|on the bottom)) of (?:the|your) deck$`,
    ),
    ({ cards, bottom }) => {
      const target = readLooseCards({ clause: cards, place: { controller: "mine", zone: "hand" } });
      return target && { kind: "Return", target, to: bottom ? "deckBottom" : "deckTop" };
    },
  ],
  [
    /^(?:trigger )?<recovery \+(?<amount>#) ?(?:\(deck\))?>$/,
    ({ amount: printed }) => {
      const amount = getPrintedCount(printed);
      return amount === undefined ? undefined : { kind: "Recover", amount };
    },
  ],
  [
    /^add this card or (?<cards>.+) from trash to hand$/,
    ({ cards }) => {
      const target = readLooseCards({ clause: cards, place: { controller: "mine", zone: "trash" } });
      return (
        target && {
          kind: "Modal",
          choose: 1,
          options: [[{ kind: "AddToHandSelf" }], [{ kind: "Return", target, to: "hand" }]],
        }
      );
    },
  ],
  [
    /^delete your opponent's (?<cards>\{cards\}) until they have as many as (?:the number of )?your security cards$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter)
        ? {
            kind: "DeleteUntilCount",
            target: { filter: { ...filter, controller: "opponent" }, count: "all" },
            untilCountSource: "mineSecurityCount",
          }
        : undefined;
    },
  ],
  [
    /^return (?:the bottom(?<count> #)?|(?<all>all)(?: of the)?) digivolution cards? of (?<target># of (?:your opponent's|their) \{cards\}) to the bottom of (?:the|their) deck$/,
    ({ count, all, target: printed }) => {
      const cardsPerTarget = count ? getPrintedCount(count) : 1;
      const target = readPrintedTarget({ clause: printed });
      return cardsPerTarget === undefined || !target
        ? undefined
        : {
            kind: "ReturnTopDigivolutionCards",
            target,
            cardsPerTarget: all ? wholeStack : cardsPerTarget,
            position: "bottom",
          };
    },
  ],
  [
    /^place (?<cards># of your \{cards\}) from (?:or from hand|hand or(?: from)?) (?:under (?:(?<self>this digimon)|(?<hosts># of your \{cards\}))(?: as its bottom digivolution cards?)?|as (?<own>this digimon's) bottom digivolution cards?)$/,
    ({ cards, self, own, hosts }) => {
      const count = getPrintedCount(cards);
      const [filter = {}] = cards?.filters ?? [];
      const host = (self ?? own) ? selfTarget : readPrintedTarget({ clause: hosts });
      return count !== undefined && host?.count === 1 && isNameOnlyFilter(filter)
        ? {
            kind: "PlaceUnder",
            target: { filter: { ...filter, controller: "mine" }, count },
            destination: { filter: host.filter, count: 1 },
            mixedSources: { battleAreaPermanents: true, hand: true },
            position: "bottom",
          }
        : undefined;
    },
  ],
  [
    /^place # of each player's (?<cards>\{cards\}) as the (?<end>top|bottom) security cards$/,
    ({ all, cards, end }) => {
      const [filter] = cards?.filters ?? [];
      return all?.values[0] === 1 && filter && isFieldFilter(filter)
        ? {
            kind: "SecurityManipulation",
            op: "placeAsSecurity",
            controller: "mine",
            source: { filter: { ...filter, controller: "mine" }, count: 1 },
            additionalSources: [{ filter: { ...filter, controller: "opponent" }, count: 1 }],
            ownerSecurity: true,
            toTop: end?.text === "top",
          }
        : undefined;
    },
  ],
  ...eggDeckForms,
  ...lastHiddenZoneForms,
  [
    /^return (?:your opponent's|their) (?<end>top|bottom) security card to the (?<place>top|bottom) of (?:the|their) deck$/,
    ({ end, place }) => ({
      kind: "Return",
      target: {
        filter: { controller: "opponent", zone: "security", position: end?.text === "top" ? "top" : "bottom" },
        count: 1,
      },
      to: place?.text === "top" ? "deckTop" : "deckBottom",
    }),
  ],
];
