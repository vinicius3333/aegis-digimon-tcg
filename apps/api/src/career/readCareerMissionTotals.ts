import { CareerService } from "@aegis/shared/career/CareerService";
import { careerRecords, type CareerVictoryRecord } from "#api/career/careerRecords";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string; victories: readonly CareerVictoryRecord[]; now: number };

const dayMs = 24 * 60 * 60 * 1000;

export async function readCareerMissionTotals({
  db,
  accountId,
  victories,
  now,
}: Params): Promise<{ wins: number; goals: number }> {
  const opened = victories.find((victory) => victory.foeId === CareerService.MISSIONS.foeId)?.firstAt ?? now;
  const dayStart = now - (now % dayMs);
  return careerRecords.readMissionTotals({ db, accountId, opened, dayStart });
}
