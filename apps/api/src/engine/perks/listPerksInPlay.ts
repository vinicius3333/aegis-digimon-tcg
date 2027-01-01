import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { GameState } from "@aegis/shared/schema/GameState";
import type { Seat } from "@aegis/shared/schema/enums";

const seats: readonly Seat[] = [0, 1];

export function listPerksInPlay({ perks }: GameState): { perk: Perk; seat: Seat }[] {
  const anomaly = perks?.anomaly;
  return [...(anomaly ? seats.map((seat) => ({ perk: anomaly, seat })) : []), ...(perks?.active ?? [])];
}
