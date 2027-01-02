import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const chosen = String.raw`(?<chosen>it|that digimon|(?:the|your|# of your) chosen \{cards\})`;
const rival = String.raw`(?<rival># of (?:your opponent's|their) \{cards\})`;

const jointForms: readonly PrintedForm<Action>[] = [chosen, rival].map((first) => [
  new RegExp(`^delete ${first} and (?:delete )?${first === chosen ? rival : chosen}$`),
  ({ chosen: own, rival: other }, subject) => {
    const target = readPrintedTarget({ clause: other });
    const isOne = own?.values.every((count) => count === 1);
    if (!subject?.fromSelectionRef || subject.count !== 1 || !isOne || target?.count !== 1) {
      return undefined;
    }
    const [main, joined] = first === chosen ? [subject, target] : [target, subject];
    return { kind: "Delete", target: main, additionalSimultaneousTargets: [joined] };
  },
]);

const spareForms: readonly PrintedForm<Action>[] = [
  [
    /^delete all (?:of )?(?<owner>your opponent's |their )?(?<cards>\{cards\}) other than (?<self>this digimon and )?(?:the|your opponent's|their) chosen (?<spared>\{cards\})$/,
    ({ owner, cards, self, spared }, subject) => {
      const [filter] = cards?.filters ?? [];
      const { kind, ...unread } = spared?.filters[0] ?? {};
      const isSameKind = filter?.kind?.join() === kind?.join() && Object.keys(unread).length === 0;
      return subject?.fromSelectionRef && filter && isSameKind && isFieldFilter(filter)
        ? {
            kind: "Delete",
            target: {
              filter: {
                ...filter,
                controller: getPrintedOwner(owner?.text),
                ...(self && { excludeSelf: true }),
                excludeSelectionRef: subject.fromSelectionRef,
              },
              count: "all",
            },
          }
        : undefined;
    },
  ],
];

const forms = [...jointForms, ...spareForms];

export function readChosenRemoval({ clause, subject }: PrintedPartParams): Action | undefined {
  return readFirstMatch({ clause, forms, subject });
}
