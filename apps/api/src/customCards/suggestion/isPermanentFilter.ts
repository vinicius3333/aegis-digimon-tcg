import type { Filter } from "@aegis/shared/effects/ir/filters/filter";

export function isPermanentFilter({ kind }: Filter): boolean {
  return kind?.every((known) => known === "Digimon" || known === "Tamer") === true;
}
