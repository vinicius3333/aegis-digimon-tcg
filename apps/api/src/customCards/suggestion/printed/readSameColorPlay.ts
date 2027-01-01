import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";

const sameColor =
  /^(?<start>(?:you may )?(?:play or use|play|use) # (?:\{cards\}|cards?)) with the same colors? as the (?<card>chosen|deleted) (?<kind>\{cards\})(?<end> from .+)$/;

export function readSameColorPlay({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: sameColor });
  const { kind, ...others } = printed?.kind?.filters[0] ?? {};
  if (!printed || kind?.length !== 1 || Object.keys(others).length > 0) {
    return undefined;
  }
  const look = getColorLook({ isDeleted: printed.card?.text === "deleted", chosenRef: subject?.fromSelectionRef });
  const action = look && readPrintedPlay({ clause: joinFoldedClauses([printed.start, printed.end]), subject });
  if (action?.kind === "PlayWithoutCost") {
    return [{ ...action, target: { ...action.target, filter: { ...action.target?.filter, ...look } } } as Action];
  }
  return action?.kind === "UseOptionWithoutCost" ? [{ ...action, filter: { ...action.filter, ...look } }] : undefined;
}

type LookParams = { isDeleted: boolean; chosenRef: string | undefined };

function getColorLook({ isDeleted, chosenRef }: LookParams): Filter | undefined {
  if (isDeleted) {
    return { sameColorAsLastDeleted: true };
  }
  return chosenRef ? { sameColorAsSelectionRef: chosenRef } : undefined;
}
