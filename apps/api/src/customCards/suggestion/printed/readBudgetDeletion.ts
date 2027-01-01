import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const bindAs = "budgetDigimon";
const budgeted =
  /^delete any number of your opponent's (?<cards>\{cards\}) whose combined play costs are less than or equal to the play cost of (?<measure># of your \{cards\})$/;

export function readBudgetDeletion(clause: FoldedClause): Action[] | undefined {
  const { cards, measure } = matchFoldedClause({ clause, pattern: budgeted }) ?? {};
  const [filter] = cards?.filters ?? [];
  const measured = readPrintedTarget({ clause: measure });
  if (!filter || !isFieldFilter(filter) || measured?.count !== 1) {
    return undefined;
  }
  return [
    { kind: "SelectBind", target: { ...measured, bindAs } },
    {
      kind: "Delete",
      target: {
        filter: { ...filter, controller: "opponent" },
        count: "all",
        upTo: true,
        minimum: 1,
        totalPlayCostBudgetFromSelectionRef: bindAs,
      },
    },
  ];
}
