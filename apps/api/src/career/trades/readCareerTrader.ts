import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerError } from "#api/career/CareerError";
import { careerRecords } from "#api/career/careerRecords";
import type { CareerTrader } from "#api/career/trades/CareerTrader";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string; lock?: boolean };

export async function readCareerTrader({ db, accountId, lock }: Params): Promise<CareerTrader> {
  const profile = await careerRecords.readProfile({ db, accountId, lock });
  if (!profile) {
    throw new CareerError(CareerErrorCode.NOT_STARTED.value);
  }
  const collection = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
  const victories = await careerRecords.readVictories({ db, accountId });
  return { starters: profile.starters, victories: victories.map(({ foeId }) => foeId), collection };
}
