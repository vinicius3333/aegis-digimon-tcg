import type { Target } from "@aegis/shared/effects/ir/filters/filter";

export function includeBreedingArea({ filter, ...target }: Target): Target {
  return { ...target, filter, orFilters: [{ ...filter, zone: "breeding" }] };
}
