import type { CareerBattleReward, CareerDailyRival } from "@aegis/shared/career/CareerContracts";
import { getCareerDay } from "@aegis/shared/career/getCareerDay";
import type { CareerVictoryRecord } from "#api/career/careerRecords";
import { getCareerDailyRival } from "#api/career/daily/getCareerDailyRival";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string; victories: readonly CareerVictoryRecord[]; now: number };

export async function readCareerDailyRival({
  db,
  accountId,
  victories,
  now,
}: Params): Promise<CareerDailyRival | undefined> {
  const rival = getCareerDailyRival({ victories, now });
  if (!rival) {
    return undefined;
  }
  const { rows } = await db.query<{ reward: CareerBattleReward }>(
    "SELECT reward FROM career_battles WHERE account_id=$1 AND played_at>=$2 AND won=true",
    [accountId, getCareerDay({ now }).startsAt],
  );
  return { ...rival, isPaid: rows.some(({ reward }) => reward.dailyPacks !== undefined) };
}
