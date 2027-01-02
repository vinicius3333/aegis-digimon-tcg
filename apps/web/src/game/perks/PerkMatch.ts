import type { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import type { Perk } from "@aegis/shared/roguelike/Perk";

export type PerkMatch = { viewer: Perk[]; rival: Perk[]; stake: MatchStake; anomaly?: Perk };
