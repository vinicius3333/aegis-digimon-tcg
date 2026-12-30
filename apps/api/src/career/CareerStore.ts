import { requireCareerDeckSnapshot } from "#api/career/requireCareerDeckSnapshot";
import { isDeepStrictEqual } from "node:util";
import { getCareerDismantleSnapshot } from "@aegis/shared/career/getCareerDismantleSnapshot";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import { getCareerReservedCopies } from "@aegis/shared/career/getCareerReservedCopies";
import { getCareerOpenStarters } from "@aegis/shared/career/getCareerOpenStarters";
import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { randomUUID } from "node:crypto";
import type {
  CareerBattleReward,
  CareerCollection,
  CareerDeck,
  CareerPackResult,
  CareerProfile,
  CareerProgress,
  CareerState,
} from "@aegis/shared/career/CareerContracts";
import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerService } from "@aegis/shared/career/CareerService";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findCareerStarter } from "@aegis/shared/career/findCareerStarter";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { Queryable } from "#api/db/migrator";
import type { AccountStore } from "#api/accounts/AccountStore";
import { CareerError } from "#api/career/CareerError";
import { CareerLeagueStore } from "#api/career/CareerLeagueStore";
import { careerRecords, type CareerProfileRecord } from "#api/career/careerRecords";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { getCareerChallengeProgress } from "#api/career/challenges/getCareerChallengeProgress";
import { countCareerCards } from "#api/career/countCareerCards";
import { createCareerStarterCollection } from "#api/career/createCareerStarterCollection";
import { drawCareerPacks } from "#api/career/drawCareerPacks";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { getCareerMissionProgress } from "#api/career/getCareerMissionProgress";
import { getCareerScopeKey } from "#api/career/getCareerScopeKey";
import { mergeCareerCollections } from "#api/career/mergeCareerCollections";
import { parseCareerCardCounts } from "#api/career/parseCareerCardCounts";
import { countCareerPlayerWins } from "#api/career/players/countCareerPlayerWins";
import { readLastCareerMatch } from "#api/career/players/readLastCareerMatch";
import { readCareerMissionTotals } from "#api/career/readCareerMissionTotals";
import { requireCareerBoosterCount } from "#api/career/requireCareerBoosterCount";
import { CareerTradeStore } from "#api/career/trades/CareerTradeStore";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";

type ReadParams = { db: Queryable; accountId: string };

type ProfileParams = ReadParams & { mergedSeason: number | null };

type Options = { now?: () => number; random?: () => number };

type StarterParams = { accountId: string; starter: unknown };

type BuyParams = { accountId: string; productId: unknown; amount: unknown };

type OpenParams = { accountId: string; season?: unknown; scope: CareerScope; productId: unknown; amount: unknown };

type CardParams = { accountId: string; cardId: unknown };

type CardsParams = { accountId: string; cards: unknown };

type ClaimChallengeParams = { accountId: string; challenge: unknown; tier: unknown };

type CraftParams = CardsParams & { expectedOwned: unknown; requiresDeckSlot?: unknown };

type DismantleParams = CardsParams & { expectedOwned: unknown };

type SaveDeckParams = {
  accountId: string;
  scope: CareerScope;
  deck: Omit<CareerDeck, "id" | "updatedAt">;
  id?: string;
  expectedDeck?: unknown;
  season?: unknown;
};

type DeleteDeckParams = { accountId: string; scope: CareerScope; id: string; expectedDeck: unknown; season?: unknown };

type Draft = {
  db: Queryable;
  profile: CareerProfileRecord;
  collection: CareerCollection;
  victories: string[];
  goals: string[];
};

type EditParams = {
  accountId: string;
  season?: unknown;
  scope?: CareerScope;
  edit: (draft: Draft) => void | Promise<void>;
};

export class CareerStore {
  readonly league: CareerLeagueStore;
  readonly trades: CareerTradeStore;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    private readonly accounts: AccountStore,
    { now = Date.now, random = drawCareerRandom }: Options = {},
  ) {
    this.now = now;
    this.random = random;
    this.league = new CareerLeagueStore(accounts, now);
    this.trades = new CareerTradeStore({ accounts, league: this.league, now });
  }

  async getState(accountId: string): Promise<CareerState> {
    const mergedSeason = await this.league.mergeFinishedSeasons(accountId);
    return this.readSnapshot(async (db) => {
      const profile = await this.readProfile({ db, accountId, mergedSeason });
      const league = await this.league.getLeague({ db, accountId, victories: profile?.victories ?? [] });
      return { profile, league };
    });
  }

  async getProgress(accountId: string): Promise<CareerProgress> {
    await this.accounts.ensureReady();
    return this.readSnapshot((db) => this.readProgress({ db, accountId }));
  }

  private async readSnapshot<T>(read: (db: Queryable) => Promise<T>): Promise<T> {
    const db = await this.accounts.pool.connect();
    try {
      await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const result = await read(db);
      await db.query("COMMIT");
      return result;
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
  }

  private async readProgress({ db, accountId }: ReadParams): Promise<CareerProgress> {
    const profile = await careerRecords.readProfile({ db, accountId });
    if (!profile) {
      return { victories: null };
    }
    const records = await careerRecords.readVictories({ db, accountId });
    const { packs } = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
    const victories = records.map((victory) => victory.foeId);
    const hasMissions = isCareerServiceOpen({ service: CareerService.MISSIONS.value, victories });
    const league = await this.league.getRank({ db, accountId, victories });
    const totals = hasMissions
      ? await readCareerMissionTotals({ db, accountId, victories: records, now: this.now() })
      : undefined;
    return {
      victories,
      starter: profile.starters[0]!,
      bits: profile.bits,
      data: profile.data,
      packCount: Object.values(packs).reduce((sum, count) => sum + count, 0),
      missions: totals ? getCareerMissionProgress(totals) : [],
      league,
    };
  }

  async start({ accountId, starter }: StarterParams): Promise<void> {
    const chosen = findCareerStarter(starter);
    if (!chosen) {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        await db.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [accountId]);
        if (await careerRecords.readProfile({ db, accountId })) {
          throw new CareerError(CareerErrorCode.ALREADY_OWNED.value);
        }
        const now = this.now();
        await db.query("INSERT INTO career_profiles (account_id, starters, created_at) VALUES ($1, $2, $3)", [
          accountId,
          JSON.stringify([chosen.value]),
          now,
        ]);
        const collection = createCareerStarterCollection({ starter: chosen, deckId: randomUUID(), now });
        await careerRecords.saveCollection({
          db,
          accountId,
          scope: CareerScope.JOURNEY.value,
          collection: { ...collection, packs: countCareerCards(careerEconomy.startingPacks) },
        });
      },
    });
  }

  async buyStarter({ accountId, starter }: StarterParams): Promise<void> {
    const chosen = Object.values(CareerShopStarter).find((entry) => entry.value === starter);
    if (!chosen) {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    await this.edit({
      accountId,
      edit: (draft) => {
        if (draft.profile.starters.includes(chosen.value)) {
          throw new CareerError(CareerErrorCode.ALREADY_OWNED.value);
        }
        if (!getCareerOpenStarters(draft).some((entry) => entry.value === chosen.value)) {
          throw new CareerError(CareerErrorCode.LOCKED.value);
        }
        if (draft.collection.decks.length >= careerDeckLimits.decksPerCollection) {
          throw new CareerError(CareerErrorCode.DECK_LIMIT.value);
        }
        this.spendBits(draft, careerEconomy.starterPrice);
        draft.profile.starters.push(chosen.value);
        draft.collection = mergeCareerCollections({
          target: draft.collection,
          source: createCareerStarterCollection({ starter: chosen, deckId: randomUUID(), now: this.now() }),
        });
      },
    });
  }

  async buyPacks({ accountId, productId, amount }: BuyParams): Promise<void> {
    const count = requireCareerBoosterCount(amount);
    await this.edit({
      accountId,
      edit: (draft) => {
        if (typeof productId !== "string" || !getCareerOpenProducts(draft).includes(productId)) {
          throw new CareerError(CareerErrorCode.LOCKED.value);
        }
        this.spendBits(draft, careerEconomy.boosterPrice * count);
        draft.collection.packs = addCareerCounts({
          counts: draft.collection.packs,
          added: { [productId]: count },
        });
      },
    });
  }

  async openPacks({ accountId, scope, productId, amount, season }: OpenParams): Promise<CareerPackResult> {
    const count = requireCareerBoosterCount(amount);
    let packs: CareerPackResult["packs"] = [];
    await this.edit({
      accountId,
      scope,
      season,
      edit: ({ collection }) => {
        if (
          typeof productId !== "string" ||
          !Object.hasOwn(collection.packs, productId) ||
          collection.packs[productId]! < count
        ) {
          throw new CareerError(CareerErrorCode.NO_PACKS.value);
        }
        packs = drawCareerPacks({ productId, amount: count, owned: collection.cards, scope, random: this.random });
        collection.packs = addCareerCounts({ counts: collection.packs, added: { [productId]: -count } });
        const drawn = packs.flat();
        collection.cards = addCareerCounts({
          counts: collection.cards,
          added: countCareerCards(drawn.map(({ cardId }) => cardId)),
        });
        collection.alternateArts = addCareerCounts({
          counts: collection.alternateArts ?? {},
          added: countCareerCards(drawn.flatMap(({ cardId, artId }) => (artId && artId !== cardId ? [artId] : []))),
        });
      },
    });
    return { state: await this.getState(accountId), packs };
  }

  async craftCard({ accountId, cardId, expectedOwned }: CardParams & { expectedOwned: unknown }): Promise<void> {
    if (typeof cardId !== "string") {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    await this.craftCards({ accountId, cards: { [cardId]: 1 }, expectedOwned: { [cardId]: expectedOwned } });
  }

  async craftCards({ accountId, cards, expectedOwned, requiresDeckSlot }: CraftParams): Promise<void> {
    if (requiresDeckSlot !== undefined && typeof requiresDeckSlot !== "boolean") {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    const expected = new Map(parseCareerCardCounts({ cards: expectedOwned, allowZero: true }));
    const entries = parseCareerCardCounts({ cards });
    if (expected.size !== entries.length || entries.some(([id]) => !expected.has(id))) {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    await this.edit({
      accountId,
      edit: (draft) => {
        this.requireService(draft, CareerService.LAB.value);
        if (requiresDeckSlot && draft.collection.decks.length >= careerDeckLimits.decksPerCollection) {
          throw new CareerError(CareerErrorCode.DECK_LIMIT.value);
        }
        const craftable = getCareerCraftableCards({ victories: draft.victories, starters: draft.profile.starters });
        const cost = entries.reduce((sum, [cardId, amount]) => {
          const price = craftable.has(cardId) ? getCareerCraftCost({ cardId }) : undefined;
          if (price === undefined) {
            throw new CareerError(CareerErrorCode.LOCKED.value);
          }
          const owned = draft.collection.cards[cardId] ?? 0;
          const before = expected.get(cardId)!;
          if (owned !== before) {
            throw new CareerError(
              owned > before ? CareerErrorCode.ALREADY_OWNED.value : CareerErrorCode.NO_CARDS.value,
            );
          }
          if (owned + amount > (getCardDefinition(cardId)?.maxCountInDeck ?? 0)) {
            throw new CareerError(CareerErrorCode.ALREADY_OWNED.value);
          }
          return sum + price * amount;
        }, 0);
        if (draft.profile.data < cost) {
          throw new CareerError(CareerErrorCode.NOT_ENOUGH_DATA.value);
        }
        draft.profile.data -= cost;
        draft.collection.cards = addCareerCounts({
          counts: draft.collection.cards,
          added: Object.fromEntries(entries),
        });
      },
    });
  }

  async dismantleCards({ accountId, cards, expectedOwned }: DismantleParams): Promise<void> {
    const entries = parseCareerCardCounts({ cards });
    await this.edit({
      accountId,
      edit: (draft) => {
        this.requireService(draft, CareerService.LAB.value);
        const { collection } = draft;
        const owned = getCareerPrintings(collection);
        const snapshot = getCareerDismantleSnapshot({ printings: owned, printingIds: entries.map(([id]) => id) });
        if (!isDeepStrictEqual(snapshot, expectedOwned)) {
          throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
        }
        const reserved = getCareerReservedCopies(collection.decks);
        let gained = 0;
        for (const [printingId, amount] of entries) {
          const value = getCareerDismantleValue({ cardId: printingId });
          if (value === undefined) {
            throw new CareerError(CareerErrorCode.INVALID.value);
          }
          const cardId = getCareerBaseCardId(printingId);
          const remaining = (collection.cards[cardId] ?? 0) - amount;
          if (!Object.hasOwn(owned, printingId) || owned[printingId]! < amount || remaining < (reserved[cardId] ?? 0)) {
            throw new CareerError(CareerErrorCode.NO_CARDS.value);
          }
          gained += value * amount;
          if (remaining === 0) {
            delete collection.cards[cardId];
          } else {
            collection.cards[cardId] = remaining;
          }
          if (printingId !== cardId) {
            collection.alternateArts = addCareerCounts({
              counts: collection.alternateArts ?? {},
              added: { [printingId]: -amount },
            });
          }
        }
        draft.profile.data += gained;
      },
    });
  }

  async chooseCard({ accountId, cardId }: CardParams): Promise<void> {
    await this.edit({
      accountId,
      edit: (draft) => {
        if (typeof cardId !== "string" || !draft.profile.choices[0]?.cardIds.includes(cardId)) {
          throw new CareerError(CareerErrorCode.INVALID.value);
        }
        draft.profile.choices = draft.profile.choices.slice(1);
        draft.collection.cards = addCareerCounts({ counts: draft.collection.cards, added: { [cardId]: 1 } });
      },
    });
  }

  async claimChallenge({ accountId, challenge, tier }: ClaimChallengeParams): Promise<void> {
    const chosen = Object.values(CareerChallenge).find((entry) => entry.value === challenge);
    const prize = chosen?.tiers.find((_, index) => index === tier);
    if (!chosen || !prize) {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    await this.edit({
      accountId,
      edit: async ({ db, profile, collection, victories, goals }) => {
        const progress = getCareerChallengeProgress({
          goals,
          collection,
          playerWins: await countCareerPlayerWins({ db, accountId }),
          claimed: profile.challenges,
        }).find((entry) => entry.challenge === chosen.value)!;
        if (progress.claimed !== tier) {
          throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
        }
        if (progress.amount < prize.target) {
          throw new CareerError(CareerErrorCode.LOCKED.value);
        }
        const products = getCareerPrizeProducts({ victories });
        const packs = Array.from({ length: prize.packs }, () => products[Math.floor(this.random() * products.length)]!);
        profile.bits += prize.bits;
        profile.challenges[chosen.value] = progress.claimed + 1;
        collection.packs = addCareerCounts({ counts: collection.packs, added: countCareerCards(packs) });
      },
    });
  }

  async saveDeck({ accountId, scope, deck, id, expectedDeck, season }: SaveDeckParams): Promise<string> {
    const deckId = id ?? randomUUID();
    await this.edit({
      accountId,
      scope,
      season,
      edit: ({ collection }) => {
        const required = countCareerCards([...deck.mainDeck, ...deck.eggDeck]);
        if (Object.entries(required).some(([cardId, count]) => count > (collection.cards[cardId] ?? 0))) {
          throw new CareerError(CareerErrorCode.NO_CARDS.value);
        }
        const saved = { ...deck, id: deckId, updatedAt: this.now() };
        if (id !== undefined) {
          requireCareerDeckSnapshot({ deck: collection.decks.find((entry) => entry.id === id), expectedDeck });
          collection.decks = collection.decks.map((entry) => (entry.id === id ? saved : entry));
          return;
        }
        if (collection.decks.length >= careerDeckLimits.decksPerCollection) {
          throw new CareerError(CareerErrorCode.DECK_LIMIT.value);
        }
        collection.decks = [...collection.decks, saved];
      },
    });
    return deckId;
  }

  async deleteDeck({ accountId, scope, id, expectedDeck, season }: DeleteDeckParams): Promise<void> {
    await this.edit({
      accountId,
      scope,
      season,
      edit: ({ collection }) => {
        requireCareerDeckSnapshot({ deck: collection.decks.find((entry) => entry.id === id), expectedDeck });
        collection.decks = collection.decks.filter((entry) => entry.id !== id);
      },
    });
  }

  private requireService(draft: Draft, service: CareerService): void {
    if (!isCareerServiceOpen({ service, victories: draft.victories })) {
      throw new CareerError(CareerErrorCode.LOCKED.value);
    }
  }

  private spendBits(draft: Draft, price: number): void {
    if (draft.profile.bits < price) {
      throw new CareerError(CareerErrorCode.NOT_ENOUGH_BITS.value);
    }
    draft.profile.bits -= price;
  }

  private async edit({
    accountId,
    scope = CareerScope.JOURNEY.value,
    season: expectedSeason,
    edit,
  }: EditParams): Promise<void> {
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const profile = await careerRecords.readProfile({ db, accountId, lock: true });
        if (!profile) {
          throw new CareerError(CareerErrorCode.NOT_STARTED.value);
        }
        const season = this.league.getSeason();
        if (scope === CareerScope.LEAGUE.value) {
          if (expectedSeason !== season) throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
        } else {
          await this.league.requireSettledJourney({ db, accountId, current: season });
        }
        const key = getCareerScopeKey({ scope, season });
        const collection =
          scope === CareerScope.LEAGUE.value
            ? await this.league.readSeasonCollection({ db, accountId, season })
            : await careerRecords.readCollection({ db, accountId, scope: key });
        if (scope === CareerScope.LEAGUE.value && Object.keys(collection.cards).length === 0) {
          throw new CareerError(CareerErrorCode.NOT_JOINED.value);
        }
        const victories = await careerRecords.readVictories({ db, accountId });
        const draft: Draft = {
          db,
          profile,
          collection,
          victories: victories.map((victory) => victory.foeId),
          goals: victories.filter((victory) => victory.goalMet).map((victory) => victory.foeId),
        };
        if (
          scope === CareerScope.LEAGUE.value &&
          !getCareerJourneyProgress({ victories: draft.victories }).isComplete
        ) {
          throw new CareerError(CareerErrorCode.LOCKED.value);
        }
        await edit(draft);
        await careerRecords.saveProfile({ db, accountId, profile: draft.profile });
        await careerRecords.saveCollection({ db, accountId, scope: key, collection: draft.collection });
      },
    });
  }

  private async readProfile({ db, accountId, mergedSeason }: ProfileParams): Promise<CareerProfile | null> {
    const profile = await careerRecords.readProfile({ db, accountId });
    if (!profile) {
      return null;
    }
    const collection = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
    const victories = await careerRecords.readVictories({ db, accountId });
    const latest = await db.query<{ reward: CareerBattleReward }>(
      "SELECT reward FROM career_battles WHERE account_id=$1 ORDER BY played_at DESC LIMIT 1",
      [accountId],
    );
    const totals = await readCareerMissionTotals({ db, accountId, victories, now: this.now() });
    const { choices, challenges, ...balance } = profile;
    const goals = victories.filter((victory) => victory.goalMet).map((victory) => victory.foeId);
    return {
      ...balance,
      choice: choices[0] ?? null,
      victories: victories.map((victory) => victory.foeId),
      goals,
      collection,
      missions: getCareerMissionProgress(totals),
      lastReward: latest.rows[0]?.reward ?? null,
      lastMatch: await readLastCareerMatch({ db, accountId }),
      challenges: getCareerChallengeProgress({
        goals,
        collection,
        playerWins: await countCareerPlayerWins({ db, accountId }),
        claimed: challenges,
      }),
      mergedSeason,
    };
  }
}
