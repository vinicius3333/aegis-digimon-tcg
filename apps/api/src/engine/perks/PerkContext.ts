import type { Seat } from "@aegis/shared/schema/enums";
import type { GameEngine } from "#api/engine/GameEngine";

export type PerkContext = { engine: GameEngine; seat: Seat };
