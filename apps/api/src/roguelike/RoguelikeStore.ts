import { randomUUID } from "node:crypto";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { drawPerkOffer } from "@aegis/shared/roguelike/drawPerkOffer";
import { getRoguelikePrize } from "@aegis/shared/roguelike/getRoguelikePrize";
import { holdPerk } from "@aegis/shared/roguelike/holdPerk";
import { holdsLegendary } from "@aegis/shared/roguelike/holdsLegendary";
import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { RoguelikeClaimResult } from "@aegis/shared/roguelike/RoguelikeClaimResult";
import { roguelikePrizes } from "@aegis/shared/roguelike/roguelikePrizes";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { RoguelikeRunStatus } from "@aegis/shared/roguelike/RoguelikeRunStatus";
import { settleRoguelikeRun } from "@aegis/shared/roguelike/settleRoguelikeRun";
import type { AccountStore } from "#api/accounts/AccountStore";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { CareerError } from "#api/career/CareerError";
import { careerRecords } from "#api/career/careerRecords";
import { countCareerCards } from "#api/career/countCareerCards";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { countPaidCareerMatches } from "#api/career/players/countPaidCareerMatches";
import { lockCareerPlayers } from "#api/career/players/lockCareerPlayers";
import { payCareerMatch } from "#api/career/players/payCareerMatch";
import type { Queryable } from "#api/db/migrator";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";
import { roguelikeRecords } from "#api/roguelike/roguelikeRecords";

type Params = { accounts: AccountStore; now?: () => number; random?: () => number };

type AccountParams = { accountId: string };

type ChoosePerkParams = AccountParams & { perk: unknown };

type EditParams = AccountParams & { edit: (run: RoguelikeRun) => void };

type MatchPlayer = { accountId: string; runId: string };

type RecordParams = {
  matchId: string;
  players: readonly [MatchPlayer] | readonly [MatchPlayer, MatchPlayer];
  winnerAccountId: string | null;
  isDraw: boolean;
  stake: MatchStake;
  turnCount: number;
  winnerSecurityCount: number;
};

type SettleParams = Pick<RecordParams, "matchId" | "stake"> &
  MatchPlayer & { db: Queryable; won: boolean; isFullGame: boolean; paidBits: number | undefined };

type PayBotMatchParams = Pick<SettleParams, "db" | "accountId" | "won" | "isFullGame">;

export type RoguelikeSeat = { runId: string; perks: Perk[]; victories: string[] };

export class RoguelikeStore {
  private readonly accounts: AccountStore;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor({ accounts, now = Date.now, random = drawCareerRandom }: Params) {
    this.accounts = accounts;
    this.now = now;
    this.random = random;
  }

  async start({ accountId }: AccountParams): Promise<void> {
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        if (!(await careerRecords.readProfile({ db, accountId, lock: true }))) {
          throw new CareerError(CareerErrorCode.NOT_STARTED.value);
        }
        if (await roguelikeRecords.readRun({ db, accountId })) {
          throw new CareerError(CareerErrorCode.ALREADY_OWNED.value);
        }
        await db.query(
          `INSERT INTO career_roguelike_runs (id, account_id, status, hearts, perk_offer, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            randomUUID(),
            accountId,
            RoguelikeRunStatus.PLAYING.value,
            roguelikeRules.hearts,
            JSON.stringify(this.drawOffer({ perks: [], wins: 0 })),
            this.now(),
          ],
        );
      },
    });
  }

  async choosePerk({ accountId, perk }: ChoosePerkParams): Promise<void> {
    await this.edit({
      accountId,
      edit: (run) => {
        const chosen = run.offer.find((entry) => entry === perk);
        if (chosen === undefined) {
          throw new CareerError(CareerErrorCode.INVALID.value);
        }
        run.perks = holdPerk({ perks: run.perks, perk: chosen });
        run.offer = [];
      },
    });
  }

  async retire({ accountId }: AccountParams): Promise<void> {
    await this.edit({
      accountId,
      edit: (run) => {
        run.status = RoguelikeRunStatus.FINISHED.value;
        run.offer = [];
      },
    });
  }

  async claim({ accountId }: AccountParams): Promise<RoguelikeClaimResult["prize"]> {
    return runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const profile = await careerRecords.readProfile({ db, accountId, lock: true });
        const run = await roguelikeRecords.readRun({ db, accountId, lock: true });
        if (!profile || run?.status !== RoguelikeRunStatus.FINISHED.value) {
          throw new CareerError(CareerErrorCode.INVALID.value);
        }
        const victories = await readBeatenFoes({ db, accountId });
        const { bits, data, packs: packCount } = getRoguelikePrize({ run, victories });
        const products = getCareerPrizeProducts({ victories });
        const packs = countCareerCards(
          Array.from({ length: packCount }, () => products[Math.floor(this.random() * products.length)]!),
        );
        profile.bits += bits;
        profile.data += data;
        await careerRecords.saveProfile({ db, accountId, profile });
        const collection = await careerRecords.readCollection({ db, accountId });
        await careerRecords.saveCollection({
          db,
          accountId,
          collection: { ...collection, packs: addCareerCounts({ counts: collection.packs, added: packs }) },
        });
        await db.query("UPDATE career_roguelike_runs SET claimed_at=$2 WHERE id=$1", [run.id, this.now()]);
        return { bits, data, packs };
      },
    });
  }

  async prepareSeat({ accountId }: AccountParams): Promise<RoguelikeSeat | undefined> {
    await this.accounts.ensureReady();
    const db = this.accounts.pool;
    const run = await roguelikeRecords.readRun({ db, accountId });
    if (run?.status !== RoguelikeRunStatus.PLAYING.value || run.offer.length > 0) {
      return undefined;
    }
    return { runId: run.id, perks: run.perks, victories: await readBeatenFoes({ db, accountId }) };
  }

  async getStake(accountIds: readonly [string, string]): Promise<MatchStake> {
    const paid = await countPaidCareerMatches({
      db: this.accounts.pool,
      accountIds,
      kind: CareerMatchKind.ROGUELIKE.value,
      now: this.now(),
    });
    return paid < careerEconomy.paidMatchesPerPair ? MatchStake.FULL.value : MatchStake.NONE.value;
  }

  async recordMatch({
    matchId,
    players,
    winnerAccountId,
    isDraw,
    stake,
    turnCount,
    winnerSecurityCount,
  }: RecordParams): Promise<void> {
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const [first, second] = players;
        let rewards: ReadonlyMap<string, CareerMatchReward> | undefined;
        if (second) {
          const locked = await lockCareerPlayers({ db, accountIds: [first.accountId, second.accountId] });
          if (!locked) {
            return;
          }
          rewards = await payCareerMatch({
            db,
            players: locked,
            kind: CareerMatchKind.ROGUELIKE.value,
            prize: { winBits: roguelikePrizes.winBits, winData: 0, winPacks: 0, lossBits: roguelikePrizes.lossBits },
            matchId,
            winnerAccountId,
            turnCount,
            winnerSecurityCount,
            now: this.now(),
            random: this.random,
          });
        }
        if (isDraw) {
          return;
        }
        for (const player of players) {
          const won = player.accountId === winnerAccountId;
          await this.settle({
            ...player,
            db,
            matchId,
            stake,
            won,
            isFullGame: won || turnCount >= careerEconomy.lossMinimumTurns,
            paidBits: rewards?.get(player.accountId)?.bits,
          });
        }
      },
    });
  }

  private async settle({
    db,
    accountId,
    runId,
    matchId,
    stake,
    won,
    isFullGame,
    paidBits,
  }: SettleParams): Promise<void> {
    const run = await roguelikeRecords.readRun({ db, accountId, lock: true });
    if (run?.id !== runId || run.status !== RoguelikeRunStatus.PLAYING.value) {
      return;
    }
    const repeated = await db.query("SELECT match_id FROM career_roguelike_matches WHERE run_id=$1 AND match_id=$2", [
      runId,
      matchId,
    ]);
    if (repeated.rows.length > 0) {
      return;
    }
    await db.query(
      "INSERT INTO career_roguelike_matches (run_id, match_id, won, stake, played_at) VALUES ($1, $2, $3, $4, $5)",
      [runId, matchId, won, stake, this.now()],
    );
    const bits = paidBits ?? (await this.payBotMatch({ db, accountId, won, isFullGame }));
    if (stake === MatchStake.NONE.value) {
      await roguelikeRecords.saveRun({ db, run: { ...run, lastMatch: { matchId, won, stake, bits, lostPerk: null } } });
      return;
    }
    const { lostPerk, ...progress } = settleRoguelikeRun({ run, won });
    await roguelikeRecords.saveRun({
      db,
      run: {
        ...run,
        ...progress,
        fullGames: run.fullGames + (isFullGame ? 1 : 0),
        offer: progress.status === RoguelikeRunStatus.PLAYING.value ? this.drawOffer(progress) : [],
        lastMatch: { matchId, won, stake, bits, lostPerk },
      },
    });
  }

  private async payBotMatch({ db, accountId, won, isFullGame }: PayBotMatchParams): Promise<number> {
    const profile = await careerRecords.readProfile({ db, accountId, lock: true });
    if (!profile || !isFullGame) {
      return 0;
    }
    const bits = won ? roguelikePrizes.botWinBits : roguelikePrizes.botLossBits;
    profile.bits += bits;
    await careerRecords.saveProfile({ db, accountId, profile });
    return bits;
  }

  private async edit({ accountId, edit }: EditParams): Promise<void> {
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const run = await roguelikeRecords.readRun({ db, accountId, lock: true });
        if (run?.status !== RoguelikeRunStatus.PLAYING.value) {
          throw new CareerError(CareerErrorCode.INVALID.value);
        }
        edit(run);
        await roguelikeRecords.saveRun({ db, run });
      },
    });
  }

  private drawOffer({ perks, wins }: Pick<RoguelikeRun, "perks" | "wins">): Perk[] {
    const hasLegendary = wins >= roguelikeRules.legendaryWins && !holdsLegendary(perks);
    return drawPerkOffer({ hasLegendary, excluded: perks, random: this.random });
  }
}

type ReadBeatenParams = AccountParams & { db: Queryable };

async function readBeatenFoes({ db, accountId }: ReadBeatenParams): Promise<string[]> {
  return (await careerRecords.readVictories({ db, accountId })).map(({ foeId }) => foeId);
}
