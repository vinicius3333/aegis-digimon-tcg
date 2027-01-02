import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string };

export async function readLastCareerMatch({ db, accountId }: Params): Promise<CareerMatchReward | null> {
  const { rows } = await db.query<{ reward: CareerMatchReward }>(
    "SELECT reward FROM career_player_matches WHERE account_id=$1 ORDER BY played_at DESC, match_id DESC LIMIT 1",
    [accountId],
  );
  return rows[0]?.reward ?? null;
}
