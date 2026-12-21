import type { DigimonWorldAvatarId } from "#shared/account/avatars";
import type { Trophy } from "#shared/achievements/TrophyContracts";
import type { CommunityDeckSummary } from "#shared/decks/community";
import type { CommunityPlayerStats } from "#shared/decks/CommunityPlayerStats";
import type { RankedTier } from "#shared/ranked/RankedTier";

export const COMMUNITY_PLAYER_DECK_LIMIT = 100;

export interface CommunityPlayer {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  avatarId: DigimonWorldAvatarId | null;
  memberSince: number;
  equippedRankedTier: RankedTier | null;
  totals: { likes: number; copies: number };
  favoriteCardId: string | null;
  showcaseDeck: CommunityDeckSummary | null;
  stats?: CommunityPlayerStats;
  trophies?: Trophy[];
  decks: CommunityDeckSummary[];
}
