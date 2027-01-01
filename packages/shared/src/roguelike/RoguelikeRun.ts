import type { MatchStake } from "#shared/roguelike/MatchStake";
import type { Perk } from "#shared/roguelike/Perk";
import type { RoguelikeRunStatus } from "#shared/roguelike/RoguelikeRunStatus";

export type RoguelikeLastMatch = {
  matchId: string;
  won: boolean;
  stake: MatchStake;
  bits: number;
  lostPerk: Perk | null;
};

export type RoguelikeRun = {
  id: string;
  status: RoguelikeRunStatus;
  wins: number;
  hearts: number;
  fullGames: number;
  perks: Perk[];
  offer: Perk[];
  lastMatch: RoguelikeLastMatch | null;
};
