import type { CareerBattleReward } from "@aegis/shared/career/CareerContracts";
import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import { CareerMatchOutcome } from "@aegis/shared/career/CareerMatchOutcome";
import { CareerService } from "@aegis/shared/career/CareerService";
import { getCareerDay } from "@aegis/shared/career/getCareerDay";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import type { CareerDayBattle } from "#api/career/daily/CareerDayBattle";
import type { CareerHistory } from "#api/career/readCareerHistory";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string; history: CareerHistory; now: number };

type JourneyRow = { goal_met: boolean; reward: CareerBattleReward; played_at: string };

type PlayerRow = { opponent_id: string | null; reward: CareerMatchReward; played_at: string };

export async function readCareerDayBattles({ db, accountId, history, now }: Params): Promise<CareerDayBattle[]> {
  const opened = findMissionsOpening(history);
  if (opened === undefined) {
    return [];
  }
  const params = [accountId, Math.max(getCareerDay({ now }).startsAt, opened + 1)];
  const journey = await db.query<JourneyRow>(
    "SELECT goal_met, reward, played_at FROM career_battles WHERE account_id=$1 AND played_at>=$2",
    params,
  );
  const players = await db.query<PlayerRow>(
    `SELECT opponent_id, reward, played_at FROM career_player_matches
     WHERE account_id=$1 AND played_at>=$2 AND paid=true`,
    params,
  );
  const battles = [
    ...journey.rows.map(({ goal_met: goalMet, reward, played_at: playedAt }) => ({
      playedAt: Number(playedAt),
      battle: {
        rivalId: reward.foeId,
        won: reward.won,
        goalMet,
        turnCount: reward.turnCount ?? 0,
        securityCount: reward.securityCount ?? 0,
      },
    })),
    ...players.rows.map(({ opponent_id: rivalId, reward, played_at: playedAt }) => ({
      playedAt: Number(playedAt),
      battle: {
        rivalId,
        won: reward.outcome === CareerMatchOutcome.WIN.value,
        goalMet: false,
        turnCount: reward.turnCount ?? 0,
        securityCount: reward.securityCount ?? 0,
      },
    })),
  ];
  return battles.sort((left, right) => left.playedAt - right.playedAt).map(({ battle }) => battle);
}

function findMissionsOpening({ victories, arenaWinTimes }: CareerHistory): number | undefined {
  const times = [...victories.map(({ firstAt }) => firstAt), ...arenaWinTimes].sort((left, right) => left - right);
  return times.find((time) =>
    isCareerServiceOpen({
      service: CareerService.MISSIONS.value,
      victories: listCareerUnlocks({
        victories: victories.filter(({ firstAt }) => firstAt <= time).map(({ foeId }) => foeId),
        arenaWins: arenaWinTimes.filter((playedAt) => playedAt <= time).length,
      }),
    }),
  );
}
