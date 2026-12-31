import type { Filter } from "@aegis/shared/effects/ir/filters/filter";

export function isNameOnlyFilter({ nameOrTrait, ...others }: Filter): boolean {
  return Object.keys(others).length === 0 && nameOrTrait?.every(({ match }) => match === "nameExact") === true;
}
