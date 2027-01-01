import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { testedTarget } from "#api/customCards/suggestion/printed/testedTarget";

export function getTestedReference({ sameTarget, count, fromSelectionRef, filter }: Target): string | undefined {
  if (count !== 1) {
    return undefined;
  }
  return sameTarget ? testedTarget : (fromSelectionRef ?? filter.boundRef);
}
