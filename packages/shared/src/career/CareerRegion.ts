import type { BotDifficulty } from "#shared/bot/BotDifficulty";
import type { CareerGoalKind } from "#shared/career/CareerGoalKind";
import type { HistoricalDeckSet } from "#shared/deckFormat";
import type { Perk } from "#shared/roguelike/Perk";
import type { CardColor } from "#shared/schema/enums";

export type CareerGoal = { kind: CareerGoalKind; amount?: number };

export type CareerFoe = {
  id: string;
  name: string;
  colors: readonly `${CardColor}`[];
  boss?: boolean;
  anomaly?: Perk;
  perk?: Perk;
  openingLevel?: 3 | 4 | 5;
  security?: 4 | 6 | 7;
  lendsUntil?: HistoricalDeckSet;
  goal: CareerGoal;
};

export type CareerRegion = {
  id: string;
  name: string;
  scene: string;
  format: HistoricalDeckSet;
  botDifficulty: BotDifficulty;
  requires?: string;
  optional?: boolean;
  isPostgame?: boolean;
  requiresCompleteJourney?: boolean;
  opens: readonly string[];
  foes: readonly CareerFoe[];
};
