import type { Filter } from "@aegis/shared/effects/ir/filters/filter";

export function isTamerFilter(filter: Filter | undefined): boolean {
  return JSON.stringify(filter) === '{"kind":["Tamer"]}';
}
