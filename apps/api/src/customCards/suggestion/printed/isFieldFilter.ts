import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { isPermanentFilter } from "#api/customCards/suggestion/isPermanentFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";

export function isFieldFilter(filter: Filter): boolean {
  return isPermanentFilter(filter) || isNameOnlyFilter(filter) || filter.or?.every(isFieldFilter) === true;
}
