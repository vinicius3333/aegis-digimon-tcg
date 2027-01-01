import type { Target } from "@aegis/shared/effects/ir/filters/filter";

export function repeatTarget(target: Target): Target {
  const isChosen =
    typeof target.count === "number" &&
    !target.isSelf &&
    target.sourceRef === undefined &&
    target.fromSelectionRef === undefined &&
    target.filter.boundRef === undefined;
  return isChosen ? { filter: {}, count: target.count, sameTarget: true } : target;
}
