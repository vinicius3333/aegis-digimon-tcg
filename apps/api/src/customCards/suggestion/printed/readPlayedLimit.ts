import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";

const limited = /^it can't digivolve(?<level> to level #)?$/;
const highestLevel = 7;

export function readPlayedLimit({ clause, subject }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: limited });
  const isKnown = !printed?.level || printed.level.values[0] === highestLevel;
  return printed && isKnown && subject?.filter.boundRef
    ? {
        kind: "Restrict",
        target: subject,
        restriction: printed.level ? "digivolveToLevel7" : "digivolve",
        duration: "permanent",
      }
    : undefined;
}
