import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";

const related =
  /^(?<start>(?:it|that digimon|the chosen digimon) may digivolve into (?:an? |# )?\{cards\}) with a different name that includes (?:its|that digimon's|the chosen digimon's) name(?<end> from .+)$/;

export function readRelatedDigivolution({ clause, ...context }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: related });
  const action =
    printed && readPrintedDigivolution({ ...context, clause: joinFoldedClauses([printed.start, printed.end]) });
  return action?.kind === "Digivolve"
    ? [{ ...action, nameIncludesDigivolvingTarget: true, differentNameFromDigivolvingTarget: true }]
    : undefined;
}
