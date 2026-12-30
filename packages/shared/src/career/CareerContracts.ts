import type { DigimonWorldAvatarId } from "#shared/account/avatars";
import type { CareerShopStarter } from "#shared/career/CareerShopStarter";
import type { CareerLeagueBand } from "#shared/career/CareerLeagueBand";
import type { CareerChallengeProgress } from "#shared/career/CareerChallengeProgress";
import type { CareerMatchReward } from "#shared/career/CareerMatchReward";
import type { CareerMission } from "#shared/career/CareerMission";
import type { CareerScope } from "#shared/career/CareerScope";
import type { CareerStarter } from "#shared/career/CareerStarter";
import type { PackCard } from "#shared/packOpening/PackCard";

export type CareerCounts = Record<string, number>;

export type CareerDeck = {
  id: string;
  name: string;
  mainDeck: string[];
  eggDeck: string[];
  updatedAt: number;
};

export type CareerCollection = {
  cards: CareerCounts;
  alternateArts?: CareerCounts;
  packs: CareerCounts;
  decks: CareerDeck[];
};

export type CareerMissionProgress = { mission: CareerMission; progress: number; paid: boolean };

export type CareerBattleReward = {
  matchId: string;
  foeId: string;
  won: boolean;
  firstWin: boolean;
  goalMet: boolean;
  bits: number;
  missionBits?: number;
  data?: number;
  packs: CareerCounts;
};

export type CareerCardChoice = { foeId: string; cardIds: string[] };

export type CareerLeagueStanding = {
  place: number;
  displayName: string;
  avatarId?: DigimonWorldAvatarId | null;
  avatarUrl?: string | null;
  rating: number;
  wins: number;
  losses: number;
  isSelf: boolean;
};

export type CareerDeckSnapshot = Pick<CareerDeck, "name" | "mainDeck" | "eggDeck">;

export type CareerLeagueJoin =
  | { starter: CareerStarter }
  | { deckId: string; expectedDeck: CareerDeckSnapshot }
  | { accountDeckId: string; expectedDeck: CareerDeckSnapshot };

export type CareerLeagueEntry = {
  starter: CareerStarter | null;
  rating: number;
  wins: number;
  losses: number;
  packsLeft: number;
  collection: CareerCollection;
};

export type CareerLeague = {
  season: number;
  week: number;
  endsAt: number;
  entry: CareerLeagueEntry | null;
  standings: CareerLeagueStanding[];
};

export type CareerProfile = {
  starters: CareerShopStarter[];
  bits: number;
  data: number;
  victories: string[];
  goals: string[];
  collection: CareerCollection;
  missions: CareerMissionProgress[];
  choice: CareerCardChoice | null;
  lastReward: CareerBattleReward | null;
  lastMatch: CareerMatchReward | null;
  challenges: CareerChallengeProgress[];
  mergedSeason: number | null;
};

export type CareerState = { profile: CareerProfile | null; league: CareerLeague };

export type CareerLeagueRank = { rating: number; decks: { id: string; band: CareerLeagueBand }[] };

export type CareerSummary = {
  victories: string[];
  starter: CareerStarter;
  bits: number;
  data: number;
  packCount: number;
  missions: CareerMissionProgress[];
  league: CareerLeagueRank | null;
};

export type CareerProgress = CareerSummary | { victories: null };

export type CareerDeckInput = {
  scope: CareerScope;
  season?: number;
  expectedDeck?: CareerDeckSnapshot;
  id?: string;
  name: string;
  mainDeck: string[];
  eggDeck: string[];
};

export type CareerDeckSaveResult = CareerState & { savedDeckId: string };

export type CareerPackResult = { state: CareerState; packs: PackCard[][] };
