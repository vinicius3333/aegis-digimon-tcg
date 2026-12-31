import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import { printedDurations } from "#api/customCards/suggestion/printedDurations";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

type Params = { clause: FoldedClause | undefined; isContinuous?: boolean };

export function readPrintedDuration({ clause, isContinuous }: Params): EffectDurationRef | undefined {
  if (isContinuous) {
    return clause ? undefined : "permanent";
  }
  return clause && printedDurations[clause.text];
}
