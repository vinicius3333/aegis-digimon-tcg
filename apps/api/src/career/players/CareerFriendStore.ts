import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import type { AccountStore } from "#api/accounts/AccountStore";
import { careerRecords } from "#api/career/careerRecords";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { lockCareerPlayers, type CareerPlayer } from "#api/career/players/lockCareerPlayers";
import { payCareerMatch } from "#api/career/players/payCareerMatch";
import type { Queryable } from "#api/db/migrator";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";

type Options = { now?: () => number; random?: () => number };

type PrepareParams = { accountId: string; deckId: unknown };

type RecordParams = {
  matchId: string;
  accountIds: readonly [string, string];
  winnerAccountId: string | null;
  turnCount: number;
};

type PairParams = { db: Queryable; players: readonly [CareerPlayer, CareerPlayer]; now: number };

const dayMs = 24 * 60 * 60 * 1000;

export class CareerFriendStore {
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    private readonly accounts: AccountStore,
    { now = Date.now, random = drawCareerRandom }: Options = {},
  ) {
    this.now = now;
    this.random = random;
  }

  async prepareDeck({ accountId, deckId }: PrepareParams): Promise<CareerDeckSnapshot | undefined> {
    await this.accounts.ensureReady();
    const db = this.accounts.pool;
    if (!(await careerRecords.readProfile({ db, accountId }))) {
      return undefined;
    }
    const { decks, cards } = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
    const deck = decks.find(({ id }) => id === deckId);
    if (!deck || getCareerDeckProblem({ deck, owned: cards, format: CareerLeagueBand.STANDARD.value })) {
      return undefined;
    }
    return deck;
  }

  async recordMatch({ matchId, accountIds, winnerAccountId, turnCount }: RecordParams): Promise<void> {
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const players = await lockCareerPlayers({ db, accountIds });
        if (!players) {
          return;
        }
        const repeated = await db.query(
          "SELECT match_id FROM career_player_matches WHERE account_id=$1 AND match_id=$2",
          [players[0].accountId, matchId],
        );
        if (repeated.rows.length > 0) {
          return;
        }
        const now = this.now();
        await payCareerMatch({
          db,
          players,
          kind: CareerMatchKind.FRIEND.value,
          matchId,
          winnerAccountId,
          turnCount,
          isWithinPairLimit:
            (await this.countPaidMatches({ db, players, now })) < careerEconomy.leagueRatedGamesPerPair,
          ratingChanges: [0, 0],
          now,
          random: this.random,
        });
      },
    });
  }

  private async countPaidMatches({ db, players: [first, second], now }: PairParams): Promise<number> {
    const { rows } = await db.query<{ match_id: string }>(
      `SELECT DISTINCT match_id FROM career_player_matches
       WHERE ((account_id=$1 AND opponent_id=$2) OR (account_id=$2 AND opponent_id=$1))
         AND kind=$3 AND paid=true AND played_at>$4`,
      [first.accountId, second.accountId, CareerMatchKind.FRIEND.value, now - dayMs],
    );
    return rows.length;
  }
}
