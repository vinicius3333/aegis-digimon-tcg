import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { restoreCareerLeagueStarter } from "#api/career/restoreCareerLeagueStarter";
import { borrowCareerDeck } from "#api/career/borrowCareerDeck";
import { randomUUID } from "node:crypto";
import type {
  CareerCollection,
  CareerDeck,
  CareerLeague,
  CareerLeagueRank,
  CareerLeagueStanding,
} from "@aegis/shared/career/CareerContracts";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findCareerStarter } from "@aegis/shared/career/findCareerStarter";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import { getCareerLeaguePackLimit } from "@aegis/shared/career/getCareerLeaguePackLimit";
import { getCareerLeagueSeason } from "@aegis/shared/career/getCareerLeagueSeason";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { AccountStore } from "#api/accounts/AccountStore";
import { resolveAccountAvatar, type AccountAvatarRow } from "#api/accounts/resolveAccountAvatar";
import { CareerError } from "#api/career/CareerError";
import { careerRecords } from "#api/career/careerRecords";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { createCareerStarterCollection } from "#api/career/createCareerStarterCollection";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { getCareerScopeKey } from "#api/career/getCareerScopeKey";
import { mergeCareerCollections } from "#api/career/mergeCareerCollections";
import { lockCareerPlayers } from "#api/career/players/lockCareerPlayers";
import { payCareerMatch } from "#api/career/players/payCareerMatch";
import { requireCareerBoosterCount } from "#api/career/requireCareerBoosterCount";
import type { Queryable } from "#api/db/migrator";
import { calculateElo } from "#api/ranked/calculateElo";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";

type EntryRow = {
  season: number;
  account_id: string;
  starter: CareerStarter | typeof CareerScope.JOURNEY.value;
  rating: number;
  wins: number;
  losses: number;
  packs_claimed: number;
  joined_at: string;
};

type JoinParams = {
  accountId: string;
  season: unknown;
  expectedDeck?: unknown;
  starter?: unknown;
  deckId?: unknown;
  accountDeckId?: unknown;
};

type ClaimParams = { accountId: string; season: unknown; productId: unknown; amount: unknown };

type PrepareParams = { accountId: string; deckId: unknown; format: DeckFormat; season: number };

type RecordParams = {
  matchId: string;
  season: number;
  format: DeckFormat;
  accountIds: readonly [string, string];
  winnerAccountId: string | null;
  turnCount: number;
};

type ProgressParams = { db: Queryable; accountId: string; victories: readonly string[] };

type AccessParams = { db: Queryable; accountId: string };

type EntryParams = { db: Queryable; season: number; accountId: string; lock?: boolean };

type CollectionParams = AccessParams & { season: number; entry?: EntryRow };

type SeasonsParams = { db: Queryable; accountId: string; current: number };

type StandingRow = Pick<EntryRow, "rating" | "wins" | "losses"> & AccountAvatarRow & { display_name: string };

type StandingAvatar = Pick<CareerLeagueStanding, "avatarId" | "avatarUrl">;

function getStandingAvatar({ avatarId, avatarUrl }: StandingAvatar): StandingAvatar {
  return { avatarId, avatarUrl: avatarId ? null : avatarUrl };
}

const standingsLimit = 50;
const dayMs = 24 * 60 * 60 * 1000;
const qualifiedEntries = `FROM career_league_entries entries
  JOIN (
    SELECT account_id, COUNT(DISTINCT foe_id) AS defeated
    FROM career_battles
    WHERE won=true AND foe_id = ANY($2::text[])
      AND account_id IN (SELECT account_id FROM career_league_entries WHERE season=$1)
    GROUP BY account_id
  ) progress ON progress.account_id = entries.account_id AND progress.defeated = $3`;

const leagueScope = CareerScope.LEAGUE.value;

function getLoanScope(scope: string): string {
  return `${scope}:loan`;
}

export class CareerLeagueStore {
  constructor(
    private readonly accounts: AccountStore,
    private readonly now: () => number = Date.now,
    private readonly random: () => number = drawCareerRandom,
  ) {}

  getSeason(): number {
    return getCareerLeagueSeason({ now: this.now() }).season;
  }

  private async readAccess({ db, accountId }: AccessParams) {
    const records = await careerRecords.readVictories({ db, accountId });
    const victories = records.map(({ foeId }) => foeId);
    return getCareerJourneyProgress({ victories }).isComplete ? victories : undefined;
  }

  async readSeasonCollection({ db, accountId, season, entry }: CollectionParams): Promise<CareerCollection> {
    const scope = getCareerScopeKey({ scope: leagueScope, season });
    const collection = await careerRecords.readCollection({ db, accountId, scope });
    const current = entry ?? (await this.readEntry({ db, accountId, season }));
    if (current?.starter !== CareerStarter.GABUMON.value) {
      return collection;
    }
    return restoreCareerLeagueStarter({ collection, joinedAt: Number(current.joined_at) });
  }

  async getLeague({ db, accountId, victories }: ProgressParams): Promise<CareerLeague> {
    const { season, week, endsAt } = getCareerLeagueSeason({ now: this.now() });
    if (!getCareerJourneyProgress({ victories }).isComplete) {
      return { season, week, endsAt, entry: null, standings: [] };
    }
    const entry = await this.readEntry({ db, season, accountId });
    const standings = await this.readStandings({ db, season, accountId, entry });
    const player = entry
      ? {
          starter: entry.starter === CareerScope.JOURNEY.value ? null : entry.starter,
          rating: entry.rating,
          wins: entry.wins,
          losses: entry.losses,
          packsLeft: getCareerLeaguePackLimit({ week }) - entry.packs_claimed,
          collection: await this.readSeasonCollection({ db, accountId, season, entry }),
        }
      : null;
    return { season, week, endsAt, entry: player, standings };
  }

  async getRank({ db, accountId, victories }: ProgressParams): Promise<CareerLeagueRank | null> {
    if (!getCareerJourneyProgress({ victories }).isComplete) {
      return null;
    }
    const season = this.getSeason();
    const entry = await this.readEntry({ db, season, accountId });
    if (!entry) {
      return null;
    }
    const scope = getCareerScopeKey({ scope: leagueScope, season });
    const { decks } = await careerRecords.readCollection({ db, accountId, scope });
    return {
      rating: entry.rating,
      decks: decks.map(({ id }) => ({ id, band: CareerLeagueBand.STANDARD.value })),
    };
  }

  async join({
    accountId,
    starter,
    deckId,
    accountDeckId,
    expectedDeck,
    season: expectedSeason,
  }: JoinParams): Promise<void> {
    const chosen = findCareerStarter(starter);
    if (
      [starter, deckId, accountDeckId].filter((value) => value !== undefined).length !== 1 ||
      (starter !== undefined && !chosen)
    ) {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        if (!(await careerRecords.readProfile({ db, accountId, lock: true }))) {
          throw new CareerError(CareerErrorCode.NOT_STARTED.value);
        }
        if (!(await this.readAccess({ db, accountId }))) {
          throw new CareerError(CareerErrorCode.LOCKED.value);
        }
        const now = this.now();
        const { season } = getCareerLeagueSeason({ now });
        if (season !== expectedSeason) throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
        await this.requireSettledJourney({ db, accountId, current: season });
        if (await this.readEntry({ db, season, accountId })) {
          throw new CareerError(CareerErrorCode.ALREADY_OWNED.value);
        }
        const scope = getCareerScopeKey({ scope: leagueScope, season });
        let collection: CareerCollection;
        if (chosen) {
          collection = createCareerStarterCollection({
            starter: chosen,
            scope: leagueScope,
            deckId: randomUUID(),
            now,
          });
        } else {
          collection = await borrowCareerDeck({ db, accountId, deckId, accountDeckId, expectedDeck, now });
          await careerRecords.saveCollection({ db, accountId, scope: getLoanScope(scope), collection });
        }
        await db.query(
          "INSERT INTO career_league_entries (season, account_id, starter, rating, joined_at) VALUES ($1, $2, $3, $4, $5)",
          [season, accountId, chosen?.value ?? CareerScope.JOURNEY.value, careerEconomy.leagueStartingRating, now],
        );
        await careerRecords.saveCollection({ db, accountId, scope, collection });
      },
    });
  }

  async claimPacks({ accountId, productId, amount, season: expectedSeason }: ClaimParams): Promise<void> {
    const count = requireCareerBoosterCount(amount);
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        await careerRecords.readProfile({ db, accountId, lock: true });
        const { season, week } = getCareerLeagueSeason({ now: this.now() });
        if (season !== expectedSeason) throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
        const entry = await this.readEntry({ db, season, accountId, lock: true });
        if (!entry) {
          throw new CareerError(CareerErrorCode.NOT_JOINED.value);
        }
        const victories = await this.readAccess({ db, accountId });
        if (!victories || typeof productId !== "string" || !getCareerOpenProducts({ victories }).includes(productId)) {
          throw new CareerError(CareerErrorCode.LOCKED.value);
        }
        if (entry.packs_claimed + count > getCareerLeaguePackLimit({ week })) {
          throw new CareerError(CareerErrorCode.NO_PACKS.value);
        }
        const scope = getCareerScopeKey({ scope: leagueScope, season });
        const collection = await this.readSeasonCollection({ db, accountId, season, entry });
        await db.query(
          "UPDATE career_league_entries SET packs_claimed=packs_claimed+$3 WHERE season=$1 AND account_id=$2",
          [season, accountId, count],
        );
        await careerRecords.saveCollection({
          db,
          accountId,
          scope,
          collection: {
            ...collection,
            packs: addCareerCounts({ counts: collection.packs, added: { [productId]: count } }),
          },
        });
      },
    });
  }

  async prepareDeck({ accountId, deckId, format, season }: PrepareParams): Promise<CareerDeck | undefined> {
    if (format !== CareerLeagueBand.STANDARD.value) {
      return undefined;
    }
    await this.accounts.ensureReady();
    const db = this.accounts.pool;
    if (season !== this.getSeason() || !(await this.readAccess({ db, accountId }))) {
      return undefined;
    }
    const entry = await this.readEntry({ db, accountId, season });
    if (!entry) {
      return undefined;
    }
    const { decks, cards } = await this.readSeasonCollection({ db, accountId, season, entry });
    const deck = decks.find((candidate) => candidate.id === deckId);
    if (season !== this.getSeason() || !deck || getCareerDeckProblem({ deck, owned: cards, format })) {
      return undefined;
    }
    return deck;
  }

  async recordMatch(params: RecordParams): Promise<void> {
    const { matchId, season, format, accountIds, winnerAccountId, turnCount } = params;
    if (format !== CareerLeagueBand.STANDARD.value) {
      return;
    }
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const players = await lockCareerPlayers({ db, accountIds });
        if (!players) {
          return;
        }
        const [{ accountId: firstId }, { accountId: secondId }] = players;
        const first = await this.readEntry({ db, season, accountId: firstId, lock: true });
        const second = await this.readEntry({ db, season, accountId: secondId, lock: true });
        const repeated = await db.query("SELECT match_id FROM career_league_matches WHERE match_id=$1", [matchId]);
        if (!first || !second || repeated.rows.length > 0) {
          return;
        }
        if (
          !(await this.readAccess({ db, accountId: firstId })) ||
          !(await this.readAccess({ db, accountId: secondId }))
        ) {
          return;
        }
        const now = this.now();
        const { rows } = await db.query<{ match_id: string }>(
          `SELECT match_id FROM career_league_matches
           WHERE first_account_id=$1 AND second_account_id=$2 AND finished_at>$3`,
          [firstId, secondId, now - dayMs],
        );
        const rated = rows.length < careerEconomy.leagueRatedGamesPerPair;
        const getScore = (own: EntryRow) => {
          if (winnerAccountId === null) {
            return 0.5;
          }
          return winnerAccountId === own.account_id ? 1 : 0;
        };
        const getChange = (own: EntryRow, rival: EntryRow) =>
          rated
            ? calculateElo({ rating: own.rating, opponentRating: rival.rating, score: getScore(own) }) - own.rating
            : 0;
        const changes = [getChange(first, second), getChange(second, first)] as const;
        await db.query(
          `INSERT INTO career_league_matches
             (match_id, season, format, first_account_id, second_account_id, winner_account_id, first_change, second_change, finished_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [matchId, season, format, firstId, secondId, winnerAccountId, ...changes, now],
        );
        for (const [index, own] of [first, second].entries()) {
          await db.query(
            `UPDATE career_league_entries SET rating=rating+$3, wins=wins+$4, losses=losses+$5
             WHERE season=$1 AND account_id=$2`,
            [
              season,
              own.account_id,
              changes[index],
              winnerAccountId === own.account_id ? 1 : 0,
              winnerAccountId !== null && winnerAccountId !== own.account_id ? 1 : 0,
            ],
          );
        }
        await payCareerMatch({
          db,
          players,
          kind: CareerMatchKind.RANKED.value,
          matchId,
          winnerAccountId,
          turnCount,
          isWithinPairLimit: rated,
          ratingChanges: changes,
          now,
          random: this.random,
        });
      },
    });
  }

  async mergeFinishedSeasons(accountId: string): Promise<number | null> {
    await this.accounts.ensureReady();
    const current = this.getSeason();
    const pending = await this.readUnmergedSeasons({ db: this.accounts.pool, accountId, current });
    if (pending.length === 0) {
      return null;
    }
    return runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        await careerRecords.readProfile({ db, accountId, lock: true });
        const seasons = await this.readUnmergedSeasons({ db, accountId, current });
        let target = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
        for (const season of seasons) {
          const scope = getCareerScopeKey({ scope: leagueScope, season });
          const source = await this.readSeasonCollection({ db, accountId, season });
          const loan = await careerRecords.readCollection({ db, accountId, scope: getLoanScope(scope) });
          target = mergeCareerCollections({ target, source, loan });
          await db.query("UPDATE career_league_entries SET merged_at=$3 WHERE season=$1 AND account_id=$2", [
            season,
            accountId,
            this.now(),
          ]);
        }
        await careerRecords.saveCollection({ db, accountId, scope: CareerScope.JOURNEY.value, collection: target });
        return seasons.at(-1) ?? null;
      },
    });
  }

  async requireSettledJourney(params: SeasonsParams): Promise<void> {
    if ((await this.readUnmergedSeasons(params)).length > 0) {
      throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
    }
  }

  private async readUnmergedSeasons({ db, accountId, current }: SeasonsParams): Promise<number[]> {
    const { rows } = await db.query<{ season: number }>(
      "SELECT season FROM career_league_entries WHERE account_id=$1 AND merged_at IS NULL AND season<$2 ORDER BY season",
      [accountId, current],
    );
    return rows.map((row) => row.season);
  }

  private async readEntry({ db, season, accountId, lock = false }: EntryParams): Promise<EntryRow | undefined> {
    const { rows } = await db.query<EntryRow>(
      `SELECT season, account_id, starter, rating, wins, losses, packs_claimed, joined_at
       FROM career_league_entries WHERE season=$1 AND account_id=$2${lock ? " FOR UPDATE" : ""}`,
      [season, accountId],
    );
    return rows[0];
  }

  private async readStandings({ db, season, accountId, entry }: CollectionParams): Promise<CareerLeagueStanding[]> {
    const qualification = [season, careerRivalIds, careerRivalIds.length];
    const { rows } = await db.query<StandingRow>(
      `SELECT accounts.id, accounts.display_name, accounts.avatar_id, accounts.avatar_url, accounts.avatar_image_version,
              entries.rating, entries.wins, entries.losses
       ${qualifiedEntries} JOIN accounts ON accounts.id=entries.account_id
       WHERE entries.season=$1 ORDER BY entries.rating DESC, entries.wins DESC, entries.joined_at, entries.account_id LIMIT ${standingsLimit}`,
      qualification,
    );
    const standings = rows.map((row, index) => ({
      place: index + 1,
      displayName: row.display_name,
      ...getStandingAvatar(resolveAccountAvatar(row)),
      rating: row.rating,
      wins: row.wins,
      losses: row.losses,
      isSelf: row.id === accountId,
    }));
    if (!entry || standings.some((standing) => standing.isSelf)) {
      return standings;
    }
    const above = await db.query<{ total: string }>(
      `SELECT COUNT(*) AS total ${qualifiedEntries}
       WHERE entries.season=$1 AND (
         entries.rating > $4
         OR (entries.rating = $4 AND entries.wins > $5)
         OR (entries.rating = $4 AND entries.wins = $5 AND entries.joined_at < $6)
         OR (entries.rating = $4 AND entries.wins = $5 AND entries.joined_at = $6 AND entries.account_id < $7)
       )`,
      [...qualification, entry.rating, entry.wins, entry.joined_at, accountId],
    );
    const {
      rows: [account],
    } = await db.query<AccountAvatarRow & { display_name: string }>(
      "SELECT id, display_name, avatar_id, avatar_url, avatar_image_version FROM accounts WHERE id=$1",
      [accountId],
    );
    if (!account) return standings;
    return [
      ...standings,
      {
        place: Number(above.rows[0]?.total ?? 0) + 1,
        displayName: account.display_name,
        ...getStandingAvatar(resolveAccountAvatar(account)),
        rating: entry.rating,
        wins: entry.wins,
        losses: entry.losses,
        isSelf: true,
      },
    ];
  }
}
