import type { Perk } from "@aegis/shared/roguelike/Perk";

export type CareerMatch = {
  deckId: string;
  foeId?: string;
  dailyAnomaly?: Perk;
  isFriendGame?: boolean;
  friendName?: string;
  isRoguelike?: boolean;
};
