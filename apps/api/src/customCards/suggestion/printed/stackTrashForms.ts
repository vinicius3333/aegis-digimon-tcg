import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const rivalCards = String.raw`(?:your opponent's|their) \{cards\}`;
const rival = String.raw`(?<target># of ${rivalCards})`;

export const stackTrashForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^trash any (?<count>#) (?:digivolution )?cards? (?:from|under|of) (?<cards>${rivalCards})$`),
    ({ count, cards }) => {
      const amount = getPrintedCount(count);
      const [filter] = cards?.filters ?? [];
      return amount !== undefined && filter && isFieldFilter(filter)
        ? {
            kind: "TrashDigivolution",
            target: {
              filter: { digivolutionCards: "hasAny", ...filter, controller: "opponent" },
              count: "all",
            },
            amount,
            scope: "acrossDigimon",
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^trash any (?:digivolution card (?:of|from|under)|(?<count>#) (?:digivolution )?cards? (?:of|from|under)) ${rival}$`,
    ),
    ({ count, target }) => {
      const amount = count ? getPrintedCount(count) : 1;
      const affected = readPrintedTarget({ clause: target });
      return amount === undefined || !affected
        ? undefined
        : { kind: "TrashDigivolution", target: affected, amount, choose: true };
    },
  ],
  [
    new RegExp(
      `^trash (?:the digivolution card at the bottom of|(?:the )?(?<count>#) digivolution cards at the bottom of|(?<upTo>up to )?(?<loose>#) digivolution cards? (?:of|from|under)) ${rival}$`,
    ),
    ({ count, upTo, loose, target }) => {
      const printed = count ?? loose;
      const amount = printed ? getPrintedCount(printed) : 1;
      const affected = readPrintedTarget({ clause: target });
      return amount === undefined || !affected
        ? undefined
        : { kind: "TrashDigivolution", target: affected, amount, fromTop: false, ...(upTo && { upTo: true }) };
    },
  ],
  [
    new RegExp(`^trash the top or bottom digivolution card (?:of|from|under) ${rival}$`),
    ({ target }) => {
      const affected = readPrintedTarget({ clause: target });
      return (
        affected && {
          kind: "Modal",
          choose: 1,
          options: [true, false].map((fromTop) => [
            { kind: "TrashDigivolution", target: affected, amount: 1, fromTop },
          ]),
        }
      );
    },
  ],
  [
    /^trash its (?<end>top|bottom) (?:(?<count>#) digivolution cards|digivolution card)$/,
    ({ end, count }, subject) => {
      const amount = count ? getPrintedCount(count) : 1;
      return amount === undefined || !subject
        ? undefined
        : { kind: "TrashDigivolution", target: subject, amount, fromTop: end?.text === "top" };
    },
  ],
  [
    new RegExp(
      `^(?<verb>trash|return) the top (?<count>#) stacked cards of ${rival}(?<deck> to the top of the deck)?$`,
    ),
    ({ verb, count, target, deck }) => {
      const amount = getPrintedCount(count);
      const affected = readPrintedTarget({ clause: target });
      const isReturn = verb?.text === "return";
      if (amount === undefined || !affected || isReturn !== (deck !== undefined)) {
        return undefined;
      }
      return isReturn
        ? { kind: "ReturnTopDigivolutionCards", target: affected, cardsPerTarget: amount, order: "any" }
        : { kind: "TrashTopStackedCards", target: affected, amount };
    },
  ],
];
