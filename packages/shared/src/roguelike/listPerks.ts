import { Perk } from "#shared/roguelike/Perk";
import type { PerkKind } from "#shared/roguelike/PerkKind";

export function listPerks(kind: PerkKind): Perk[] {
  return Object.values(Perk)
    .filter((perk) => perk.kind === kind)
    .map((perk) => perk.value);
}
