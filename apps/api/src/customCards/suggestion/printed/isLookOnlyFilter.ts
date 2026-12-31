import type { Filter } from "@aegis/shared/effects/ir/filters/filter";

export function isLookOnlyFilter(filter: Filter | undefined): filter is Filter {
  return Object.keys(filter ?? {}).join() === "nameOrTrait";
}
