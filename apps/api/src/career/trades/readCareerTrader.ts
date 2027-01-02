import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerError } from "#api/career/CareerError";
import { careerRecords } from "#api/career/careerRecords";
import { readCareerHistory } from "#api/career/readCareerHistory";
import type { CareerTrader } from "#api/career/trades/CareerTrader";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string; lock?: boolean };

export async function readCareerTrader({ db, accountId, lock }: Params): Promise<CareerTrader> {
  const profile = await careerRecords.readProfile({ db, accountId, lock });
  if (!profile) {
    throw new CareerError(CareerErrorCode.NOT_STARTED.value);
  }
  const collection = await careerRecords.readCollection({ db, accountId });
  const { unlocks } = await readCareerHistory({ db, accountId });
  return { starters: profile.starters, victories: unlocks, collection };
}
