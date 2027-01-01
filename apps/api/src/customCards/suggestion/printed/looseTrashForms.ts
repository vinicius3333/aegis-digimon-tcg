import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readLooseCards } from "#api/customCards/suggestion/printed/readLooseCards";

const rivalStack = "(?:your opponent's|their) security stack";
const bothStacks = "both players' security stacks?";

export const looseTrashForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^trash (?<cards>${printedPatterns.looseCards}) from hand$`),
    ({ cards }) => {
      const target = readLooseCards({ clause: cards, place: { controller: "mine", zone: "hand" } });
      return target && { kind: "Trash", target };
    },
  ],
  [
    /^your opponent trashes (?:any )?# cards? (?:in|from) their (?:hand or security stack|security stack or hand)$/,
    ({ all }) => {
      const count = getPrintedCount(all);
      return count === undefined
        ? undefined
        : {
            kind: "Trash",
            target: { filter: { controller: "opponent", zone: ["hand", "security"] }, count },
            chooser: "opponent",
          };
    },
  ],
  [
    /^trash (?:all (?:of )?(?<cards>your opponent's|their|your) security cards|all (?:of the )?cards (?:in|from) (?<stack>your opponent's|their|your) security stack|(?<whole>your opponent's|their|your) entire security stack)$/,
    ({ cards, stack, whole }) => ({
      kind: "SecurityManipulation",
      op: "trashTop",
      controller: (cards ?? stack ?? whole)?.text === "your" ? "mine" : "opponent",
      leaveCount: 0,
    }),
  ],
  [
    /^trash (?:all (?:of the )?cards (?:in|from) your opponent's hand|your opponent's (?:entire )?hand)$/,
    () => ({ kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count: "all" } }),
  ],
  [
    /^(?:look at|search) your opponent's hand(?:,and | and |\.(?:then,)?)trash (?<count>#) (?<cards>\{cards\}|cards?) (?:among|from|in) it$/,
    ({ count: printed, cards }) => {
      const count = getPrintedCount(printed);
      return count === undefined
        ? undefined
        : {
            kind: "Trash",
            target: { filter: { ...cards?.filters[0], controller: "opponent", zone: "hand" }, count },
            revealHand: true,
          };
    },
  ],
  [
    /^trash any # of (?:your opponent's|their) security cards$/,
    ({ all }) => {
      const count = getPrintedCount(all);
      return count === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "opponent", zone: "security" }, count } };
    },
  ],
  [
    new RegExp(
      `^trash (?:both players' top security cards?|the top cards? of ${bothStacks}|(?<count>#) cards? from the top of ${bothStacks})$`,
    ),
    ({ count: printed }) => {
      const amount = printed ? getPrintedCount(printed) : 1;
      return amount === undefined
        ? undefined
        : { kind: "SecurityManipulation", op: "trashTop", controller: "mine", bothPlayers: true, amount };
    },
  ],
  [
    new RegExp(
      `^trash (?:the top )?cards (?:of|from(?: the top of)?) (?:(?<both>${bothStacks})|${rivalStack}|(?<own>your security stack)) (?:so that|until) (?:it has|they have|you have|there (?:is|are)) (?<left>#) (?:security cards?|(?:(?:security )?cards? )?(?:left|remaining))$`,
    ),
    ({ both, own, left }) => {
      const leaveCount = getPrintedCount(left);
      return leaveCount === undefined
        ? undefined
        : {
            kind: "SecurityManipulation",
            op: "trashTop",
            controller: both || own ? "mine" : "opponent",
            ...(both && { bothPlayers: true }),
            leaveCount,
          };
    },
  ],
  [
    /^trash (?:the top or bottom card of (?<stack>your opponent's|their|your) security stack|(?<owner>your opponent's|their|your) top or bottom security card)$/,
    ({ stack, owner }) => ({
      kind: "SecurityManipulation",
      op: "trashTop",
      controller: getPrintedOwner((stack ?? owner)?.text) === "mine" ? "mine" : "opponent",
      amount: 1,
      chooseTopOrBottom: true,
    }),
  ],
  [
    /^(?:your opponent adds|they add) (?:the top card of their security stack|their top security card) to hand$/,
    () => ({ kind: "SecurityManipulation", op: "toHand", controller: "opponent", amount: 1, toTop: true }),
  ],
];
