import type { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import type { DeckListing } from "@/game/decks";

export type CareerLeagueGame = { deck: DeckListing; band: typeof CareerLeagueBand.STANDARD.value; isPractice: boolean };
