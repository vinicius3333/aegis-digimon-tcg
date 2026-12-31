import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { isPermanentFilter } from "#api/customCards/suggestion/isPermanentFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";

export function isFieldFilter(filter: Filter): boolean {
  const { kind, nameOrTrait } = filter;
  const isNamed = !kind && isNameOnlyFilter({ nameOrTrait });
  return isPermanentFilter(filter) || isNamed || filter.or?.every(isFieldFilter) === true;
}
