import type { Perk } from "#shared/roguelike/Perk";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";

type Params = { perks: readonly Perk[]; perk: Perk };

export function holdPerk({ perks, perk }: Params): Perk[] {
  return [...perks, perk].slice(-roguelikeRules.heldPerks);
}
