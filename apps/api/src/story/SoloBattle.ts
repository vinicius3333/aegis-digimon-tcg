import type { BotDifficulty } from "@aegis/shared/bot/BotDifficulty";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { ScenarioFixture } from "#api/engine/scenario/types";

export type SoloBattleCareer = {
  foeId: string;
  format: DeckFormat;
  botDifficulty: BotDifficulty;
  personaId?: string;
  dailyAnomaly?: Perk;
};

export type SoloBattle = {
  id: string;
  playerName?: string;
  deckName: string;
  opponentName: string;
  prerequisiteId?: string;
  prerequisiteIds?: readonly string[];
  fixture: ScenarioFixture;
  shuffleDecks: boolean;
  career?: SoloBattleCareer;
};
