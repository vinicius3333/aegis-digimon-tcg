import { CareerMatchOutcome } from "@aegis/shared/career/CareerMatchOutcome";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string };

export async function countCareerPlayerWins({ db, accountId }: Params): Promise<number> {
  const { rows } = await db.query<{ total: string }>(
    "SELECT COUNT(*) AS total FROM career_player_matches WHERE account_id=$1 AND outcome=$2 AND paid=true",
    [accountId, CareerMatchOutcome.WIN.value],
  );
  return Number(rows[0]?.total ?? 0);
}
