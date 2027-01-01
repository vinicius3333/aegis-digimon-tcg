import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readNextDigivolution } from "#api/customCards/suggestion/printed/readNextDigivolution";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";

const paid =
  /^(?<next>the next time [^,]+ this turn,)by (?<cost>[^,]+),(?<change>(?:reduce|decrease) the digivolution cost by #)$/;

export function readNextPaidDigivolution({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: paid });
  const reduced = printed && readNextDigivolution(joinFoldedClauses([printed.next, printed.change]));
  const cost = printed?.cost && readPrintedCost({ clause: printed.cost, subject });
  return reduced?.kind === "CostModifier" && !reduced.into && reduced.target && cost
    ? [
        {
          kind: "Replacement",
          event: "wouldDigivolve",
          mode: "reduceCost",
          amount: reduced.amount,
          sourceFilter: reduced.target.filter,
          cost,
          optional: true,
          duration: "forTheTurn",
        } as Action,
      ]
    : undefined;
}
