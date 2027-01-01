import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { budgetMoveForms } from "#api/customCards/suggestion/printed/budgetMoveForms";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { hostedTrashForms } from "#api/customCards/suggestion/printed/hostedTrashForms";
import { hiddenZoneForms } from "#api/customCards/suggestion/printed/hiddenZoneForms";
import { jointDeleteForms } from "#api/customCards/suggestion/printed/jointDeleteForms";
import { looseReturnForms } from "#api/customCards/suggestion/printed/looseReturnForms";
import { looseTrashForms } from "#api/customCards/suggestion/printed/looseTrashForms";
import { readChosenAction } from "#api/customCards/suggestion/printed/readChosenAction";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { zoneMoveForms } from "#api/customCards/suggestion/printed/zoneMoveForms";

const rivals = String.raw`(?:your opponent's|their) (?<cards>\{cards\})`;

const forms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(
      `^delete up to (?<limit>#) (?:(?<power>dp)(?:'s)?|(?<level>levels?'?s?)|play costs?(?:'s?)?) (?:in )?total worth of ${rivals}$`,
    ),
    ({ limit, power, level, cards }) => {
      const budget = getPrintedCount(limit);
      const [filter] = cards?.filters ?? [];
      if (budget === undefined || !filter || !isFieldFilter(filter)) {
        return undefined;
      }
      const chosen = { ...filter, controller: "opponent" as const };
      if (level) {
        return { kind: "DeleteLevelBudget", filter: { ...chosen, hasLevel: true }, baseBudget: budget, upTo: true };
      }
      return power
        ? { kind: "Delete", target: { filter: chosen, count: "all", totalDpCap: budget } }
        : { kind: "DeleteBudget", minimum: 1, filter: chosen, budget, upTo: true };
    },
  ],
  [
    /^your opponent may delete (?<cards># of their \{cards\})$/,
    ({ cards }) => {
      const count = getPrintedCount(cards);
      const [filter] = cards?.filters ?? [];
      return count !== undefined && filter && isFieldFilter(filter)
        ? {
            kind: "Delete",
            target: { filter: { ...filter, controller: "opponent" }, count, chooser: "opponent" },
            optional: true,
            controller: "opponent",
          }
        : undefined;
    },
  ],
  [
    /^trash (?<cards># of (?<owner>your opponent's|their|your) \{cards\}) in the battle area$/,
    ({ cards, owner }) => {
      const count = getPrintedCount(cards);
      const [filter] = cards?.filters ?? [];
      return count !== undefined && filter?.kind?.join() === "Option"
        ? {
            kind: "Trash",
            target: {
              filter: {
                ...filter,
                controller: getPrintedOwner(owner?.text),
                zone: "battleArea",
                placedInBattleAreaByEffect: true,
              },
              count,
            },
          }
        : undefined;
    },
  ],
  [
    /^trash (?:the top (?:stacked )?card of this digimon|this digimon's top stacked card)$/,
    () => ({ kind: "Trash", target: { ...selfTarget, topCardOnly: true } }),
  ],
  ...jointDeleteForms,
  ...budgetMoveForms,
  ...zoneMoveForms,
  ...looseReturnForms,
  ...looseTrashForms,
  ...hostedTrashForms,
  ...hiddenZoneForms,
];

export function readPrintedRemoval(clause: FoldedClause): Action | undefined {
  return readChosenAction({ clause, read: (chosen) => readFirstMatch({ clause: chosen, forms }) });
}
