import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";

export type CareerMatch = { deckId: string; foeId?: string; leagueGame?: CareerLeagueGame; isFriendGame?: boolean };
