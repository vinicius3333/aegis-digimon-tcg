import { findPerk } from "#shared/roguelike/findPerk";
import type { Perk } from "#shared/roguelike/Perk";
import { PerkKind } from "#shared/roguelike/PerkKind";

export function holdsLegendary(perks: readonly Perk[]): boolean {
  return perks.some((perk) => findPerk(perk)?.kind === PerkKind.LEGENDARY.value);
}
