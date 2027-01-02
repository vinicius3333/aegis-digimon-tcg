import type { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountIds: readonly [string, string]; kind: CareerMatchKind; now: number };

const dayMs = 24 * 60 * 60 * 1000;

export async function countPaidCareerMatches({ db, accountIds, kind, now }: Params): Promise<number> {
  const { rows } = await db.query<{ match_id: string }>(
    `SELECT DISTINCT match_id FROM career_player_matches
     WHERE ((account_id=$1 AND opponent_id=$2) OR (account_id=$2 AND opponent_id=$1))
       AND kind=$3 AND paid=true AND played_at>$4`,
    [...accountIds, kind, now - dayMs],
  );
  return rows.length;
}
