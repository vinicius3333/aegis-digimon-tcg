import type { CareerShopStarter } from "#shared/career/CareerShopStarter";
import type { CareerChallengeProgress } from "#shared/career/CareerChallengeProgress";
import type { CareerMatchReward } from "#shared/career/CareerMatchReward";
import type { CareerMission } from "#shared/career/CareerMission";
import type { CareerStarter } from "#shared/career/CareerStarter";
import type { Perk } from "#shared/roguelike/Perk";
import type { RoguelikeRun } from "#shared/roguelike/RoguelikeRun";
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
  dailyPacks?: number;
  turnCount?: number;
  securityCount?: number;
};

export type CareerDailyRival = { foeId: string; anomaly: Perk; isPaid: boolean };

export type CareerBoosterChoice = { foeId: string };

export type CareerDeckSnapshot = Pick<CareerDeck, "name" | "mainDeck" | "eggDeck">;

export type CareerProfile = {
  starters: CareerShopStarter[];
  bits: number;
  data: number;
  victories: string[];
  arenaWins: number;
  goals: string[];
  collection: CareerCollection;
  missions: CareerMissionProgress[];
  dailyRival?: CareerDailyRival;
  choice: CareerBoosterChoice | null;
  lastReward: CareerBattleReward | null;
  lastMatch: CareerMatchReward | null;
  challenges: CareerChallengeProgress[];
  roguelike: RoguelikeRun | null;
};

export type CareerState = { profile: CareerProfile | null };

export type CareerSummary = {
  victories: string[];
  starter: CareerStarter;
  bits: number;
  data: number;
  packCount: number;
  missions: CareerMissionProgress[];
};

export type CareerProgress = CareerSummary | { victories: null };

export type CareerDeckInput = {
  expectedDeck?: CareerDeckSnapshot;
  id?: string;
  name: string;
  mainDeck: string[];
  eggDeck: string[];
};

export type CareerDeckSaveResult = CareerState & { savedDeckId: string };

export type CareerPackResult = { state: CareerState; packs: PackCard[][] };
