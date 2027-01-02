import { careerRecords, type CareerProfileRecord } from "#api/career/careerRecords";
import type { Queryable } from "#api/db/migrator";

export type CareerPlayer = { accountId: string; profile: CareerProfileRecord };

type Params = { db: Queryable; accountIds: readonly [string, string] };

export async function lockCareerPlayers({
  db,
  accountIds,
}: Params): Promise<readonly [CareerPlayer, CareerPlayer] | undefined> {
  const [firstId, secondId] = [...accountIds].sort() as [string, string];
  if (firstId === secondId) {
    return undefined;
  }
  const first = await careerRecords.readProfile({ db, accountId: firstId, lock: true });
  const second = await careerRecords.readProfile({ db, accountId: secondId, lock: true });
  if (!first || !second) {
    return undefined;
  }
  return [
    { accountId: firstId, profile: first },
    { accountId: secondId, profile: second },
  ];
}
