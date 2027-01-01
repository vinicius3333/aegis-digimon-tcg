import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";

const limited =
  /^(?<lead>.*\{cards\}) with a play cost (?:equal to or lower than|less than or equal to) the number of digivolution cards of (?<count>#) of your (?<holders>\{cards\})(?:'s)?(?<rest> from .+)$/;

export function readStackLimitedPlay(clause: FoldedClause): Action | undefined {
  const { lead, count, holders, rest } = matchFoldedClause({ clause, pattern: limited }) ?? {};
  const [holder] = holders?.filters ?? [];
  if (!lead || !rest || !holder || getPrintedCount(count) !== 1) {
    return undefined;
  }
  const action = readPrintedPlay({ clause: joinFoldedClauses([lead, rest]) });
  const filter = action?.kind === "PlayWithoutCost" ? action.target.filter : undefined;
  if (action?.kind !== "PlayWithoutCost" || !filter || "playCostLte" in filter || "playCostLteScaling" in filter) {
    return undefined;
  }
  const playCostLteScaling = {
    per: 1,
    filter: { ...holder, controller: "mine" as const },
    unit: "digivolutionCardsOfFiltered" as const,
  };
  return { ...action, target: { ...action.target, filter: { ...filter, playCostLte: 0, playCostLteScaling } } };
}
