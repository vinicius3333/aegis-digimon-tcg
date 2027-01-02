import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { findPerk } from "@aegis/shared/roguelike/findPerk";
import type { RoguelikeLastMatch, RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import type { RoguelikeRunStatus } from "@aegis/shared/roguelike/RoguelikeRunStatus";
import type { Queryable } from "#api/db/migrator";

type Row = {
  id: string;
  status: RoguelikeRunStatus;
  wins: number;
  hearts: number;
  full_games: number;
  perks: string[];
  perk_offer: string[];
  last_match: RoguelikeLastMatch | null;
};

type ReadParams = { db: Queryable; accountId: string; lock?: boolean };

type ReadWinsParams = { db: Queryable; accountId: string };

type SaveParams = { db: Queryable; run: RoguelikeRun };

export const roguelikeRecords = {
  async readRun({ db, accountId, lock = false }: ReadParams): Promise<RoguelikeRun | null> {
    const { rows } = await db.query<Row>(
      `SELECT id, status, wins, hearts, full_games, perks, perk_offer, last_match
       FROM career_roguelike_runs WHERE account_id=$1 AND claimed_at IS NULL${lock ? " FOR UPDATE" : ""}`,
      [accountId],
    );
    const row = rows[0];
    return row
      ? {
          id: row.id,
          status: row.status,
          wins: row.wins,
          hearts: row.hearts,
          fullGames: row.full_games,
          perks: listKnownPerks(row.perks),
          offer: listKnownPerks(row.perk_offer),
          lastMatch: row.last_match,
        }
      : null;
  },

  async readWinTimes({ db, accountId }: ReadWinsParams): Promise<number[]> {
    const { rows } = await db.query<{ played_at: string }>(
      `SELECT matches.played_at FROM career_roguelike_matches matches
       JOIN career_roguelike_runs runs ON runs.id=matches.run_id
       WHERE runs.account_id=$1 AND matches.won=true AND matches.stake<>$2 ORDER BY matches.played_at`,
      [accountId, MatchStake.NONE.value],
    );
    return rows.map((row) => Number(row.played_at));
  },

  async saveRun({ db, run }: SaveParams): Promise<void> {
    await db.query(
      `UPDATE career_roguelike_runs
       SET status=$2, wins=$3, hearts=$4, full_games=$5, perks=$6, perk_offer=$7, last_match=$8 WHERE id=$1`,
      [
        run.id,
        run.status,
        run.wins,
        run.hearts,
        run.fullGames,
        JSON.stringify(run.perks),
        JSON.stringify(run.offer),
        run.lastMatch && JSON.stringify(run.lastMatch),
      ],
    );
  },
};

function listKnownPerks(values: readonly string[]): Perk[] {
  return values.flatMap((value) => findPerk(value)?.value ?? []);
}
