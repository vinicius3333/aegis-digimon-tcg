import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { CareerMatchOutcome } from "@aegis/shared/career/CareerMatchOutcome";
import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { careerRecords } from "#api/career/careerRecords";
import { countCareerCards } from "#api/career/countCareerCards";
import type { CareerPlayer } from "#api/career/players/lockCareerPlayers";
import type { Queryable } from "#api/db/migrator";

type Params = {
  db: Queryable;
  players: readonly [CareerPlayer, CareerPlayer];
  kind: CareerMatchKind;
  matchId: string;
  winnerAccountId: string | null;
  turnCount: number;
  isWithinPairLimit: boolean;
  ratingChanges: readonly [number, number];
  now: number;
  random: () => number;
};

type OutcomeParams = { accountId: string; winnerAccountId: string | null };

type DrawParams = { db: Queryable; accountId: string; packCount: number; random: () => number };

type OpponentParams = { db: Queryable; accountId: string };

const prizeByKind = {
  [CareerMatchKind.RANKED.value]: {
    winBits: careerEconomy.leagueWinBits,
    lossBits: careerEconomy.leagueLossBits,
    winPacks: careerEconomy.leagueWinPacks,
  },
  [CareerMatchKind.FRIEND.value]: {
    winBits: careerEconomy.friendWinBits,
    lossBits: careerEconomy.friendLossBits,
    winPacks: 0,
  },
};

function getOutcome({ accountId, winnerAccountId }: OutcomeParams): CareerMatchOutcome {
  if (winnerAccountId === null) {
    return CareerMatchOutcome.DRAW.value;
  }
  return winnerAccountId === accountId ? CareerMatchOutcome.WIN.value : CareerMatchOutcome.LOSS.value;
}

async function drawPacks({ db, accountId, packCount, random }: DrawParams): Promise<Record<string, number>> {
  if (packCount === 0) {
    return {};
  }
  const victories = (await careerRecords.readVictories({ db, accountId })).map(({ foeId }) => foeId);
  const products = getCareerPrizeProducts({ victories });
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
  matchId,
  winnerAccountId,
  turnCount,
  isWithinPairLimit,
  ratingChanges,
  now,
  random,
}: Params): Promise<void> {
  const { winBits, lossBits, winPacks } = prizeByKind[kind];
  const [first, second] = players;
  for (const { own, opponent, ratingChange } of [
    { own: first, opponent: second, ratingChange: ratingChanges[0] },
    { own: second, opponent: first, ratingChange: ratingChanges[1] },
  ]) {
    const { accountId, profile } = own;
    const outcome = getOutcome({ accountId, winnerAccountId });
    const isWin = outcome === CareerMatchOutcome.WIN.value;
    const isPaid = isWithinPairLimit && (isWin || turnCount >= careerEconomy.lossMinimumTurns);
    const bits = isWin ? winBits : lossBits;
    const reward: CareerMatchReward = {
      matchId,
      kind,
      outcome,
      opponentName: await readOpponentName({ db, accountId: opponent.accountId }),
      bits: isPaid ? bits : 0,
      packs: await drawPacks({ db, accountId, packCount: isPaid && isWin ? winPacks : 0, random }),
      ratingChange,
      isPaid,
    };
    await db.query(
      `INSERT INTO career_player_matches (account_id, match_id, opponent_id, kind, outcome, paid, reward, played_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [accountId, matchId, opponent.accountId, kind, outcome, isPaid, JSON.stringify(reward), now],
    );
    if (!isPaid) {
      continue;
    }
    await careerRecords.saveProfile({ db, accountId, profile: { ...profile, bits: profile.bits + reward.bits } });
    if (Object.keys(reward.packs).length > 0) {
      const scope = CareerScope.JOURNEY.value;
      const collection = await careerRecords.readCollection({ db, accountId, scope });
      await careerRecords.saveCollection({
        db,
        accountId,
        scope,
        collection: { ...collection, packs: addCareerCounts({ counts: collection.packs, added: reward.packs }) },
      });
    }
  }
}
