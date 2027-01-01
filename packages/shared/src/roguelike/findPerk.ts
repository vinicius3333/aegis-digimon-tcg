import { Perk } from "#shared/roguelike/Perk";

export function findPerk(value: string | undefined) {
  return Object.values(Perk).find((perk) => perk.value === value);
}
