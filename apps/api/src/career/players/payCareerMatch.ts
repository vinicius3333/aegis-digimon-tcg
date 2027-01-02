import type { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { CareerMatchOutcome } from "@aegis/shared/career/CareerMatchOutcome";
import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { careerRecords } from "#api/career/careerRecords";
import { countCareerCards } from "#api/career/countCareerCards";
import { getCareerMissionBits } from "#api/career/daily/getCareerMissionBits";
import { readCareerDayBattles } from "#api/career/daily/readCareerDayBattles";
import { countPaidCareerMatches } from "#api/career/players/countPaidCareerMatches";
import type { CareerPlayer } from "#api/career/players/lockCareerPlayers";
import { readCareerHistory } from "#api/career/readCareerHistory";
import type { Queryable } from "#api/db/migrator";

type Prize = { winBits: number; winData: number; winPacks: number; lossBits: number };

type Params = {
  db: Queryable;
  players: readonly [CareerPlayer, CareerPlayer];
  kind: CareerMatchKind;
  prize: Prize;
  matchId: string;
  winnerAccountId: string | null;
  turnCount: number;
  winnerSecurityCount: number;
  now: number;
  random: () => number;
};

type OutcomeParams = { accountId: string; winnerAccountId: string | null };

type DrawParams = { unlocks: readonly string[]; packCount: number; random: () => number };

type OpponentParams = { db: Queryable; accountId: string };

function getOutcome({ accountId, winnerAccountId }: OutcomeParams): CareerMatchOutcome {
  if (winnerAccountId === null) {
    return CareerMatchOutcome.DRAW.value;
  }
  return winnerAccountId === accountId ? CareerMatchOutcome.WIN.value : CareerMatchOutcome.LOSS.value;
}

function drawPacks({ unlocks, packCount, random }: DrawParams): Record<string, number> {
  if (packCount === 0) {
    return {};
  }
  const products = getCareerPrizeProducts({ victories: unlocks });
  return countCareerCards(Array.from({ length: packCount }, () => products[Math.floor(random() * products.length)]!));
}

async function readOpponentName({ db, accountId }: OpponentParams): Promise<string | null> {
  const { rows } = await db.query<{ display_name: string }>("SELECT display_name FROM accounts WHERE id=$1", [
    accountId,
  ]);
  return rows[0]?.display_name ?? null;
}

export async function payCareerMatch({
  db,
  players,
  kind,
  prize: { winBits, winData, winPacks, lossBits },
  matchId,
  winnerAccountId,
  turnCount,
  winnerSecurityCount,
  now,
  random,
}: Params): Promise<ReadonlyMap<string, CareerMatchReward>> {
  const rewards = new Map<string, CareerMatchReward>();
  const [first, second] = players;
  const repeated = await db.query("SELECT match_id FROM career_player_matches WHERE account_id=$1 AND match_id=$2", [
    first.accountId,
    matchId,
  ]);
  if (repeated.rows.length > 0) {
    return rewards;
  }
  const accountIds = [first.accountId, second.accountId] as const;
  const isWithinPairLimit =
    (await countPaidCareerMatches({ db, accountIds, kind, now })) < careerEconomy.paidMatchesPerPair;
  for (const [own, opponent] of [
    [first, second],
    [second, first],
  ] as const) {
    const { accountId, profile } = own;
    const outcome = getOutcome({ accountId, winnerAccountId });
    const isWin = outcome === CareerMatchOutcome.WIN.value;
    const isPaid = isWithinPairLimit && (isWin || turnCount >= careerEconomy.lossMinimumTurns);
    const securityCount = isWin ? winnerSecurityCount : 0;
    const history = await readCareerHistory({ db, accountId });
    const missionBits = isPaid
      ? getCareerMissionBits({
          unlocks: history.unlocks,
          battles: await readCareerDayBattles({ db, accountId, history, now }),
          battle: { rivalId: opponent.accountId, won: isWin, goalMet: false, turnCount, securityCount },
          now,
        })
      : 0;
    const bits = (isWin ? winBits : lossBits) + missionBits;
    const reward: CareerMatchReward = {
      matchId,
      kind,
      outcome,
      opponentName: await readOpponentName({ db, accountId: opponent.accountId }),
      bits: isPaid ? bits : 0,
      missionBits: missionBits || undefined,
      data: isPaid && isWin ? winData : 0,
      packs: drawPacks({ unlocks: history.unlocks, packCount: isPaid && isWin ? winPacks : 0, random }),
      isPaid,
      turnCount,
      securityCount,
    };
    await db.query(
      `INSERT INTO career_player_matches (account_id, match_id, opponent_id, kind, outcome, paid, reward, played_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [accountId, matchId, opponent.accountId, kind, outcome, isPaid, JSON.stringify(reward), now],
    );
    rewards.set(accountId, reward);
    if (!isPaid) {
      continue;
    }
    profile.bits += reward.bits;
    profile.data += reward.data ?? 0;
    await careerRecords.saveProfile({ db, accountId, profile });
    if (Object.keys(reward.packs).length > 0) {
      const collection = await careerRecords.readCollection({ db, accountId });
      await careerRecords.saveCollection({
        db,
        accountId,
        collection: { ...collection, packs: addCareerCounts({ counts: collection.packs, added: reward.packs }) },
      });
    }
  }
  return rewards;
}
