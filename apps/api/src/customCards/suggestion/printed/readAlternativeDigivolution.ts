import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";

const unplaced = /^(this digimon (?:may|can) digivolve into (?:an? |# )?\{cards\})(?= for )/;
const alternative = /^(?:while (?<lead>[^,]+),)?(?<change>this digimon (?:may|can) digivolve into .+)$/;

export function readAlternativeDigivolution({ clause, subject }: PrintedPartParams): Action | undefined {
  const { lead, change } = matchFoldedClause({ clause, pattern: alternative }) ?? {};
  const placed = change && { ...change, text: change.text.replace(unplaced, "$1 from hand") };
  const action = placed && readPrintedDigivolution({ clause: placed, subject });
  const condition = lead && readPrintedCondition(lead);
  return action?.kind === "Digivolve" &&
    action.costOverride !== undefined &&
    action.ignoreRequirements &&
    action.from?.join() === "hand" &&
    (condition !== undefined) === (lead !== undefined)
    ? { ...action, ...(condition && { condition }) }
    : undefined;
}
