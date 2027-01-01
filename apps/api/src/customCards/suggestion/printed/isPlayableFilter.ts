import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { isPermanentFilter } from "#api/customCards/suggestion/isPermanentFilter";

export function isPlayableFilter(filter: Filter): boolean {
  return filter.or?.every(isPlayableFilter) ?? (filter.kind === undefined || isPermanentFilter(filter));
}
