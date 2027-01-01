import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";

const limited =
  /^(?<start>[^.]+ into (?:an? |# )?\{cards\} from (?:hand or trash|trash or hand|hand|trash)) that can digivolve for (?:a|its) (?:digivolution )?cost of (?<most>#) or less(?<end> .+)?$/;

export function readLimitedDigivolution({ clause, ...context }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: limited });
  const digivolutionCostMax = getPrintedCount(printed?.most);
  const action =
    printed && readPrintedDigivolution({ ...context, clause: joinFoldedClauses([printed.start, printed.end]) });
  return action?.kind === "Digivolve" && action.into && !("filter" in action.into) && digivolutionCostMax !== undefined
    ? [{ ...action, into: { ...action.into, digivolutionCostMax } } as Action]
    : undefined;
}
