import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { readChosenAction } from "#api/customCards/suggestion/printed/readChosenAction";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { stackTrashForms } from "#api/customCards/suggestion/printed/stackTrashForms";

const rivals = String.raw`(?<target>(?:#|all) of (?:your opponent's|their) \{cards\})`;

const forms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^trash (?<upTo>up to )?(?<count>#) digivolution cards? from the (?<end>top|bottom) of ${rivals}$`),
    ({ upTo, count, end, target }) => {
      const amount = getPrintedCount(count);
      const affected = readPrintedTarget({ clause: target });
      return amount === undefined || !affected
        ? undefined
        : {
            kind: "TrashDigivolution",
            target: affected,
            amount,
            fromTop: end?.text === "top",
            ...(upTo && { upTo: true }),
          };
    },
  ],
  [
    /^place the top (?:(?<count>#) cards|card) of your deck face down (?:under (?:(?<self>this (?:tamer|digimon))|(?:(?:any|one|#) of )?your (?<cards>\{cards\}))(?: as its bottom digivolution cards?)?|as (?<own>this digimon's) bottom digivolution cards?)$/,
    ({ count: printed, self: named, own, cards }) => {
      const self = named ?? own;
      const count = printed ? getPrintedCount(printed) : 1;
      const [holder] = cards?.filters ?? [];
      return count === undefined || (!self && (!holder || !isFieldFilter(holder)))
        ? undefined
        : {
            kind: "PlaceUnder",
            target: { filter: self ? {} : { controller: "mine" }, count },
            ...(!self && { underFilter: { ...holder, controller: "mine" } }),
            fromDeckTop: true,
            position: "bottom",
            faceDown: true,
          };
    },
  ],
  [
    /^add (?:your top (?<hidden>face-down )?security card|the top card of your security stack) to hand$/,
    ({ hidden }) => ({
      kind: "SecurityManipulation",
      op: "toHand",
      controller: "mine",
      amount: 1,
      toTop: true,
      ...(hidden && { faceDownOnly: true }),
    }),
  ],
  [
    /^trash the top (?:(?<count>#) cards|card) of your deck$/,
    ({ count }) => ({ kind: "TrashTopDeck", controller: "mine", amount: getPrintedCount(count) ?? 1 }),
  ],
  [
    /^trash up to (?<count>#) cards from the top of (?<owner>your|your opponent's) deck$/,
    ({ count, owner }) => {
      const amount = getPrintedCount(count);
      return amount
        ? { kind: "TrashTopDeck", controller: getPrintedOwner(owner?.text), amount, upTo: true }
        : undefined;
    },
  ],
  ...stackTrashForms,
];

export function readPrintedStackMove({ clause, subject }: PrintedPartParams): Action | undefined {
  return readChosenAction({ clause, read: (chosen) => readFirstMatch({ clause: chosen, forms, subject }) });
}
