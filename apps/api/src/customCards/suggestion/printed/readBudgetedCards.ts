import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const budgeted =
  /^(?<choice>you may )?play up to (?<cards># \{cards\}) (?:with|and) up to (?<budget>#) total play costs? from (?<source>hand or trash|trash or hand|hand|trash) without paying the costs?$/;

export function readBudgetedCards(clause: FoldedClause): Action | undefined {
  const { choice, cards, budget, source } = matchFoldedClause({ clause, pattern: budgeted }) ?? {};
  const count = getPrintedCount(cards);
  const totalPlayCostBudget = getPrintedCount(budget);
  const [filter] = cards?.filters ?? [];
  const isPlayable = filter && isFieldFilter(filter) && filter.playCostLte === undefined;
  return isPlayable && count !== undefined && totalPlayCostBudget !== undefined
    ? {
        kind: "PlayWithoutCost",
        target: {
          filter: { ...filter, controller: "mine", playCostLte: totalPlayCostBudget },
          count,
          upTo: true,
          totalPlayCostBudget,
        },
        from: getPrintedZones(source?.text),
        payCost: false,
        ...(choice && { optional: true }),
      }
    : undefined;
}
