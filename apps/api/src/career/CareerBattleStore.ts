import type { CareerBattleReward, CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { canPlayCareerFoe } from "@aegis/shared/career/canPlayCareerFoe";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerLoanPrefix } from "@aegis/shared/career/careerLoanPrefix";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import { getCareerFoeAccess } from "@aegis/shared/career/getCareerFoeAccess";
import { getCareerPrize } from "@aegis/shared/career/getCareerPrize";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { isCareerGoalMet } from "@aegis/shared/career/isCareerGoalMet";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { AccountStore } from "#api/accounts/AccountStore";
import { careerRecords } from "#api/career/careerRecords";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { countCareerCards } from "#api/career/countCareerCards";
import { getCareerDailyRival } from "#api/career/daily/getCareerDailyRival";
import { getCareerMissionBits } from "#api/career/daily/getCareerMissionBits";
import { readCareerDailyRival } from "#api/career/daily/readCareerDailyRival";
import { readCareerDayBattles } from "#api/career/daily/readCareerDayBattles";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { readCareerHistory } from "#api/career/readCareerHistory";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";

type Options = { now?: () => number; random?: () => number };

type PrepareParams = { accountId: string; foeId: string; deckId: unknown; dailyAnomaly?: Perk };

type RecordParams = {
  accountId: string;
  matchId: string;
  foeId: string;
  won: boolean;
  mainDeck: readonly string[];
  turnCount: number;
  securityCount: number;
  isDaily?: boolean;
};

export class CareerBattleStore {
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    private readonly accounts: AccountStore,
    { now = Date.now, random = drawCareerRandom }: Options = {},
  ) {
    this.now = now;
    this.random = random;
  }

  async prepareDeck({
    accountId,
    foeId,
    deckId,
    dailyAnomaly,
  }: PrepareParams): Promise<CareerDeckSnapshot | undefined> {
    await this.accounts.ensureReady();
    const db = this.accounts.pool;
    const found = findCareerFoe(foeId);
    if (!found || typeof deckId !== "string" || !(await careerRecords.readProfile({ db, accountId }))) {
      return undefined;
    }
    const history = await careerRecords.readVictories({ db, accountId });
    const victories = history.map((victory) => victory.foeId);
    const daily = dailyAnomaly && getCareerDailyRival({ victories: history, now: this.now() });
    if (dailyAnomaly && (daily?.foeId !== foeId || daily.anomaly !== dailyAnomaly)) {
      return undefined;
    }
    if (!canPlayCareerFoe(getCareerFoeAccess({ foeId, victories }))) {
      return undefined;
    }
    const { format } = found.region;
    if (deckId.startsWith(careerLoanPrefix)) {
      const lender = findCareerFoe(deckId.slice(careerLoanPrefix.length))?.foe;
      if (!lender || !victories.includes(lender.id)) {
        return undefined;
      }
      const deck = getCareerFoeDeck({ foeId: lender.id });
      const owned = countCareerCards([...deck.mainDeck, ...deck.eggDeck]);
      return getCareerDeckProblem({ deck, owned, format }) ? undefined : { ...deck, name: lender.name };
    }
    const collection = await careerRecords.readCollection({ db, accountId });
    const deck = collection.decks.find((entry) => entry.id === deckId);
    if (!deck || getCareerDeckProblem({ deck, owned: collection.cards, format })) {
      return undefined;
    }
    return { name: deck.name, mainDeck: deck.mainDeck, eggDeck: deck.eggDeck };
  }

  async recordBattle(params: RecordParams): Promise<void> {
    const { accountId, matchId, foeId, won, mainDeck, turnCount, securityCount, isDaily } = params;
    const found = findCareerFoe(foeId);
    if (!found) {
      return;
    }
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const profile = await careerRecords.readProfile({ db, accountId, lock: true });
        const repeated = await db.query("SELECT match_id FROM career_battles WHERE account_id=$1 AND match_id=$2", [
          accountId,
          matchId,
        ]);
        if (!profile || repeated.rows.length > 0) {
          return;
        }
        const now = this.now();
        const history = await readCareerHistory({ db, accountId });
        const victories = history.victories.map((victory) => victory.foeId);
        const firstWin = won && !victories.includes(foeId);
        const goalMet = won && isCareerGoalMet({ goal: found.foe.goal, mainDeck, turnCount, securityCount });
        const firstGoal = goalMet && !history.victories.some((victory) => victory.foeId === foeId && victory.goalMet);
        const prize = getCareerPrize({ foe: found.foe, victories });
        const lossBits = turnCount >= careerEconomy.lossMinimumTurns ? careerEconomy.lossBits : 0;
        const battles = await readCareerDayBattles({ db, accountId, history, now });
        const missionBits = getCareerMissionBits({
          unlocks: history.unlocks,
          battles,
          battle: { rivalId: foeId, won, goalMet, turnCount, securityCount },
          now,
        });
        const daily =
          won && isDaily ? await readCareerDailyRival({ db, accountId, victories: history.victories, now }) : undefined;
        const dailyPacks = daily && !daily.isPaid ? careerEconomy.dailyPacks : 0;
        const packCount = (won ? prize.packs : 0) + (firstGoal ? careerEconomy.goalPacks : 0) + dailyPacks;
        const products = packCount > 0 ? getCareerPrizeProducts({ victories }) : [];
        const reward: CareerBattleReward = {
          matchId,
          foeId,
          won,
          firstWin,
          goalMet,
          bits: (won ? prize.bits : lossBits) + missionBits,
          missionBits: missionBits || undefined,
          data: won ? prize.data : 0,
          packs: countCareerCards(
            Array.from({ length: packCount }, () => products[Math.floor(this.random() * products.length)]!),
          ),
          dailyPacks: dailyPacks || undefined,
          turnCount,
          securityCount,
        };
        await db.query(
          `INSERT INTO career_battles (account_id, match_id, foe_id, won, goal_met, reward, played_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [accountId, matchId, foeId, won, goalMet, JSON.stringify(reward), now],
        );
        const collection = await careerRecords.readCollection({ db, accountId });
        profile.bits += reward.bits;
        profile.data += reward.data ?? 0;
        if (won && prize.hasBoosterChoice) {
          profile.choices = [{ foeId }, ...profile.choices];
        }
        await careerRecords.saveProfile({ db, accountId, profile });
        await careerRecords.saveCollection({
          db,
          accountId,
          collection: { ...collection, packs: addCareerCounts({ counts: collection.packs, added: reward.packs }) },
        });
      },
    });
  }
}
