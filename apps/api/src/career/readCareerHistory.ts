import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { careerRecords, type CareerVictoryRecord } from "#api/career/careerRecords";
import type { Queryable } from "#api/db/migrator";
import { roguelikeRecords } from "#api/roguelike/roguelikeRecords";

type Params = { db: Queryable; accountId: string };

export type CareerHistory = {
  victories: CareerVictoryRecord[];
  arenaWinTimes: number[];
  unlocks: string[];
};

export async function readCareerHistory({ db, accountId }: Params): Promise<CareerHistory> {
  const victories = await careerRecords.readVictories({ db, accountId });
  const arenaWinTimes = await roguelikeRecords.readWinTimes({ db, accountId });
  const unlocks = listCareerUnlocks({
    victories: victories.map(({ foeId }) => foeId),
    arenaWins: arenaWinTimes.length,
  });
  return { victories, arenaWinTimes, unlocks };
}
