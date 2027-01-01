import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import type { AccountStore } from "#api/accounts/AccountStore";
import { careerRecords } from "#api/career/careerRecords";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { lockCareerPlayers } from "#api/career/players/lockCareerPlayers";
import { payCareerMatch } from "#api/career/players/payCareerMatch";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";

type Options = { now?: () => number; random?: () => number };

type PrepareParams = { accountId: string; deckId: unknown };

type RecordParams = {
  matchId: string;
  accountIds: readonly [string, string];
  winnerAccountId: string | null;
  turnCount: number;
  winnerSecurityCount: number;
};

const prize = {
  winBits: careerEconomy.friendWinBits,
  winData: 0,
  winPacks: 0,
  lossBits: careerEconomy.friendLossBits,
};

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
    const { decks, cards } = await careerRecords.readCollection({ db, accountId });
    const deck = decks.find(({ id }) => id === deckId);
    if (!deck || getCareerDeckProblem({ deck, owned: cards, format: "standard" })) {
      return undefined;
    }
    return deck;
  }

  async recordMatch({ accountIds, ...match }: RecordParams): Promise<void> {
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const players = await lockCareerPlayers({ db, accountIds });
        if (players) {
          await payCareerMatch({
            ...match,
            db,
            players,
            kind: CareerMatchKind.FRIEND.value,
            prize,
            now: this.now(),
            random: this.random,
          });
        }
      },
    });
  }
}
