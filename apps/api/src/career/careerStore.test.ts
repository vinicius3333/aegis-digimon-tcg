import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { createCareerStarterCollection } from "#api/career/createCareerStarterCollection";
import { getCareerScopeKey } from "#api/career/getCareerScopeKey";
import { careerRecords } from "#api/career/careerRecords";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { INITIALS_AVATAR } from "@aegis/shared/account/avatars";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerBattleStore } from "#api/career/CareerBattleStore";
import { CareerStore } from "#api/career/CareerStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

let accounts: AccountStore;
let store: CareerStore;
let battles: CareerBattleStore;
let accountId: string;
let clock: number;

const seasonMs = careerLeagueCalendar.weekMs * careerLeagueCalendar.weeks;

beforeEach(async () => {
  clock = careerLeagueCalendar.startsAt + 60_000;
  accounts = new AccountStore(createMemoryPool());
  const options = { now: () => (clock += 1000), random: () => 0.3 };
  store = new CareerStore(accounts, options);
  battles = new CareerBattleStore(accounts, options);
  accountId = (await accounts.accountForIdentity("discord", "tamer", "Tamer")).id;
});

afterEach(() => accounts.close());

function snapshot({ name, mainDeck, eggDeck }: CareerDeckSnapshot) {
  return { name, mainDeck, eggDeck };
}

function winBattle(foeId: string, overrides: Partial<Parameters<CareerBattleStore["recordBattle"]>[0]> = {}) {
  return battles.recordBattle({
    accountId,
    matchId: `match-${foeId}`,
    foeId,
    won: true,
    mainDeck: getCareerFoeDeck({ foeId: "agumon" }).mainDeck,
    turnCount: 20,
    securityCount: 0,
    ...overrides,
  });
}

async function winForest() {
  for (const foeId of ["agumon", "palmon", "kunemon", "greymon"]) {
    await winBattle(foeId);
  }
}

describe("career journey", () => {
  it("starts with one starter deck, three boosters and no currency", async () => {
    expect((await store.getState(accountId)).profile).toBeNull();
    expect(await store.getProgress(accountId)).toEqual({ victories: null });
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    expect(await store.getProgress(accountId)).toEqual({
      victories: [],
      starter: "agumon",
      bits: 0,
      data: 0,
      packCount: 3,
      missions: [],
      league: null,
    });
    const { profile } = await store.getState(accountId);
    expect(profile).toMatchObject({ starters: ["agumon"], bits: 0, data: 0, victories: [], choice: null });
    expect(profile!.collection.decks[0]!.mainDeck).toHaveLength(50);
    expect(profile!.collection.packs).toEqual({ "BT01-03-V1": 1, BT4: 1, BT5: 1 });
    await expect(store.start({ accountId, starter: CareerStarter.GABUMON.value })).rejects.toThrow("already-owned");
  });

  it("opens each booster once and keeps its twelve cards", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    const before = (await store.getState(accountId)).profile!.collection.cards;
    const count = (cards: Record<string, number>) => Object.values(cards).reduce((sum, amount) => sum + amount, 0);
    const open = (productId: string, amount: number) =>
      store.openPacks({ accountId, scope: CareerScope.JOURNEY.value, productId, amount });
    await expect(open("BT5", 2)).rejects.toThrow("no-packs");
    const { packs, state } = await open("BT5", 1);
    expect(packs.map((cards) => cards.length)).toEqual([12]);
    expect(count(state.profile!.collection.cards)).toBe(count(before) + 12);
    await expect(open("BT5", 1)).rejects.toThrow("no-packs");
    await expect(open("constructor", 1)).rejects.toThrow("no-packs");
    await expect(open("BT4", 0.5)).rejects.toThrow("invalid");
  });

  it("opens several boosters at once", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    await store.buyPacks({ accountId, productId: "BT6", amount: 2 });
    const { packs, state } = await store.openPacks({
      accountId,
      scope: CareerScope.JOURNEY.value,
      productId: "BT6",
      amount: 2,
    });
    expect(packs.map((cards) => cards.length)).toEqual([12, 12]);
    expect(state.profile!.collection.packs.BT6).toBeUndefined();
  });

  it("pays each match once and keeps booster rewards exclusive to first clears", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winBattle("agumon");
    await winBattle("agumon");
    const { profile } = await store.getState(accountId);
    expect(profile!.bits).toBe(200);
    expect(profile!.lastReward).toMatchObject({ foeId: "agumon", firstWin: true, goalMet: false, bits: 200 });
    await winBattle("agumon", { matchId: "again" });
    const after = (await store.getState(accountId)).profile!;
    expect(after.bits).toBe(400);
    expect(after.lastReward).toMatchObject({ firstWin: false, bits: 200, data: 0, packs: {} });
  });

  it("adds the bonus from each distinct boss to future wins only, including rematches", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    const forest = (await store.getState(accountId)).profile!;
    expect(forest.data).toBe(0);
    await winBattle("drimogemon");
    expect((await store.getState(accountId)).profile!.data).toBe(100);
    await winBattle("greymon", { matchId: "rematch" });
    await winBattle("greymon", { matchId: "rematch" });
    const rematch = (await store.getState(accountId)).profile!;
    expect(rematch.lastReward).toMatchObject({ firstWin: false, bits: 250, data: 100 });
    expect(rematch.data).toBe(200);
    await winBattle("meteormon");
    const next = (await store.getState(accountId)).profile!;
    expect(next.lastReward).toMatchObject({ firstWin: true, bits: 550, data: 100 });
    await winBattle("agumon", { matchId: "loss", won: false });
    const loss = (await store.getState(accountId)).profile!;
    expect(loss.data).toBe(300);
    expect(loss.lastReward).toMatchObject({ bits: 50, data: 0, packs: {} });
    await winBattle("agumon", { matchId: "again" });
    const final = (await store.getState(accountId)).profile!;
    expect(final.lastReward).toMatchObject({ bits: 300, data: 200 });
    expect(final.data).toBe(500);
  });

  it("starts the completed Journey payout on the next win and pays the same match only once", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId, except: "susanoomon" });
    await winBattle("agumon");
    expect((await store.getState(accountId)).profile!.lastReward).toMatchObject({ bits: 1050, data: 1500 });
    await winBattle("susanoomon");
    const completed = (await store.getState(accountId)).profile!;
    expect(completed.lastReward).toMatchObject({ firstWin: true, bits: 1250, data: 1500 });
    expect(completed.choice?.foeId).toBe("susanoomon");
    expect(completed.victories).toHaveLength(42);
    await winBattle("susanoomon", { matchId: "first-rematch", won: false });
    const lost = (await store.getState(accountId)).profile!;
    expect(lost.lastReward).toMatchObject({ bits: 50, data: 0 });
    expect(lost.data).toBe(completed.data);
    await winBattle("agumon", { matchId: "third-win", securityCount: 2 });
    await winBattle("agumon", { matchId: "third-win", securityCount: 2 });
    const bonus = (await store.getState(accountId)).profile!;
    expect(bonus.lastReward).toMatchObject({
      firstWin: false,
      goalMet: true,
      bits: 2700,
      missionBits: 200,
      data: 12000,
    });
    expect(Object.values(bonus.lastReward!.packs)).toEqual([1]);
    expect(bonus.bits).toBe(lost.bits + 2700);
    expect(bonus.data).toBe(lost.data + 12000);
    await winBattle("agumon", { matchId: "fourth-win", securityCount: 2 });
    const repeat = (await store.getState(accountId)).profile!;
    expect(repeat.lastReward).toMatchObject({ bits: 2500, data: 12000, packs: {} });
    expect(repeat.bits).toBe(bonus.bits + 2500);
    expect(repeat.data).toBe(bonus.data + 12000);
  });

  it("pays a loss only after a real game", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winBattle("agumon", { matchId: "conceded", won: false, turnCount: 1 });
    expect((await store.getState(accountId)).profile!.bits).toBe(0);
    await winBattle("agumon", { matchId: "played", won: false, turnCount: 9 });
    const { profile } = await store.getState(accountId);
    expect(profile!.bits).toBe(50);
    expect(profile!.victories).toEqual([]);
  });

  it("gives the goal booster only once", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winBattle("agumon", { securityCount: 2 });
    await winBattle("agumon", { matchId: "again", securityCount: 5 });
    const { profile } = await store.getState(accountId);
    expect(Object.values(profile!.collection.packs).reduce((sum, amount) => sum + amount, 0)).toBe(5);
    expect(profile!.goals).toEqual(["agumon"]);
  });

  it("offers three cards after a boss and lets the player keep one", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    const { choice } = (await store.getState(accountId)).profile!;
    expect(new Set(choice!.cardIds).size).toBe(3);
    await expect(store.chooseCard({ accountId, cardId: "BT1-001" })).rejects.toThrow("invalid");
    await store.chooseCard({ accountId, cardId: choice!.cardIds[1] });
    const { profile } = await store.getState(accountId);
    expect(profile!.choice).toBeNull();
    expect(profile!.collection.cards[choice!.cardIds[1]!]).toBe(1);
  });

  it("keeps older sets in boss card choices while drawing boosters from the most recent sets", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId, except: "susanoomon" });
    battles = new CareerBattleStore(accounts, { now: () => clock, random: () => 0 });
    await winBattle("susanoomon");
    const { profile } = await store.getState(accountId);
    const recent = getCareerPrizeProducts({ victories: profile!.victories.filter((id) => id !== "susanoomon") });
    expect(profile!.lastReward!.packs).toEqual({ [recent[0]!]: 3 });
    expect(profile!.choice!.cardIds.some((id) => id.startsWith("BT1-"))).toBe(true);
  });

  it("keeps an older boss choice when another boss falls first", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    for (const foeId of ["drimogemon", "meramon", "tyrannomon", "meteormon"]) {
      await winBattle(foeId);
    }
    const { choice: newest } = (await store.getState(accountId)).profile!;
    expect(newest!.foeId).toBe("meteormon");
    await store.chooseCard({ accountId, cardId: newest!.cardIds[0] });
    const { choice: oldest } = (await store.getState(accountId)).profile!;
    expect(oldest!.foeId).toBe("greymon");
    await store.chooseCard({ accountId, cardId: oldest!.cardIds[0] });
    expect((await store.getState(accountId)).profile!.choice).toBeNull();
  });

  it("sells only open sets and never lets the balance go below zero", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await expect(store.buyPacks({ accountId, productId: "BT4", amount: 1 })).rejects.toThrow("not-enough-bits");
    await expect(store.buyPacks({ accountId, productId: "BT6", amount: 1 })).rejects.toThrow("locked");
    await expect(store.buyPacks({ accountId, productId: "BT4", amount: -1 })).rejects.toThrow("invalid");
    await winForest();
    await store.buyPacks({ accountId, productId: "BT6", amount: 2 });
    const { profile } = await store.getState(accountId);
    expect(profile!.collection.packs.BT6).toBe(2);
  });

  it("checks the starter release inside the purchase and grants the deck once", async () => {
    await expect(store.start({ accountId, starter: CareerShopStarter.ST4.value })).rejects.toThrow("invalid");
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await expect(store.buyStarter({ accountId, starter: CareerShopStarter.ST8.value })).rejects.toThrow("locked");
    await winForest();
    const before = (await store.getState(accountId)).profile!;
    await expect(store.buyStarter({ accountId, starter: CareerShopStarter.ST9.value })).rejects.toThrow("locked");
    await store.buyStarter({ accountId, starter: CareerShopStarter.ST8.value });
    await expect(store.buyStarter({ accountId, starter: CareerShopStarter.ST8.value })).rejects.toThrow(
      "already-owned",
    );
    const after = (await store.getState(accountId)).profile!;
    expect(after.starters).toEqual(["agumon", "ST8"]);
    expect(after.bits).toBe(before.bits - careerEconomy.starterPrice);
    expect(after.collection.decks.at(-1)?.mainDeck).toHaveLength(50);
    expect(after.collection.cards).toMatchObject({ "ST8-01": 4, "ST8-02": 4, "BT1-028": 4 });
  });

  it("keeps the player's balance and starter entitlement when the deck slots are full", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    const deck = { name: "Draft", mainDeck: ["ST1-03"], eggDeck: [] };
    for (let i = 1; i < careerDeckLimits.decksPerCollection; i++) {
      await store.saveDeck({ accountId, scope: CareerScope.JOURNEY.value, deck });
    }
    const before = (await store.getState(accountId)).profile!;
    await expect(store.buyStarter({ accountId, starter: CareerShopStarter.ST7.value })).rejects.toThrow("deck-limit");
    const after = (await store.getState(accountId)).profile!;
    expect(after.bits).toBe(before.bits);
    expect(after.starters).toEqual(before.starters);
    expect(after.collection).toEqual(before.collection);
  });

  it("sells the other starter decks from the first visit, once each, for their full price", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await expect(store.buyStarter({ accountId, starter: CareerStarter.GABUMON.value })).rejects.toThrow(
      "not-enough-bits",
    );
    await expect(store.buyStarter({ accountId, starter: CareerStarter.AGUMON.value })).rejects.toThrow("already-owned");
    await expect(store.buyStarter({ accountId, starter: "palmon" })).rejects.toThrow("invalid");
    await winForest();
    const { bits } = (await store.getState(accountId)).profile!;
    await store.buyStarter({ accountId, starter: CareerStarter.GABUMON.value });
    const { profile } = await store.getState(accountId);
    expect(profile).toMatchObject({ starters: ["agumon", "gabumon"], bits: bits - careerEconomy.starterPrice });
    expect(profile!.collection.cards["ST2-11"]).toBe(2);
    expect(profile!.collection.decks).toHaveLength(2);
    await expect(store.buyStarter({ accountId, starter: CareerStarter.GABUMON.value })).rejects.toThrow(
      "already-owned",
    );
  });

  it("unlocks Ranked on the last distinct victory without any bonus", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId, except: "susanoomon" });
    await winBattle("agumon", { matchId: "repeat" });
    const join = { accountId, season: store.league.getSeason(), starter: CareerStarter.GABUMON.value };
    expect((await store.getState(accountId)).profile!.victories).toHaveLength(41);
    await expect(store.league.join(join)).rejects.toThrow("locked");
    await winBattle("susanoomon");
    await store.league.join(join);
    const { profile, league } = await store.getState(accountId);
    expect(profile!.victories).toHaveLength(42);
    expect(profile!.goals).toEqual([]);
    expect(league.entry!.collection.cards["ST2-13"]).toBe(1);
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "EX13", amount: 1 });
    expect((await store.getState(accountId)).league.entry!.collection.packs).toEqual({ EX13: 1 });
  });

  it("checks an early Journey deck against current restrictions without editing it", async () => {
    await store.start({ accountId, starter: CareerStarter.GABUMON.value });
    await completeCareerJourney({ accounts, accountId });
    const original = (await store.getState(accountId)).profile!.collection.decks[0]!;
    await expect(
      store.league.join({
        season: store.league.getSeason(),
        accountId,
        deckId: original.id,
        expectedDeck: snapshot(original),
      }),
    ).rejects.toThrow("invalid");
    const { profile, league } = await store.getState(accountId);
    expect(profile!.collection.decks[0]).toEqual(original);
    expect(league.entry).toBeNull();
  });

  it("updates only the untouched legacy Ranked starter and preserves pulls across reads and writes", async () => {
    const starter = CareerStarter.GABUMON;
    await store.start({ accountId, starter: starter.value });
    await completeCareerJourney({ accounts, accountId });
    await store.league.join({ season: store.league.getSeason(), accountId, starter: starter.value });
    const { league, profile } = await store.getState(accountId);
    const { id: deckId, updatedAt: now } = league.entry!.collection.decks[0]!;
    const original = createCareerStarterCollection({ starter, deckId, now });
    original.cards["ST2-06"] = original.cards["ST2-06"]! + 1;
    original.cards["BT4-011"] = 1;
    original.alternateArts = { "BT4-011_P1": 1 };
    const scope = getCareerScopeKey({ scope: CareerScope.LEAGUE.value, season: league.season });
    await careerRecords.saveCollection({ db: accounts.pool, accountId, scope, collection: original });
    const goal = { accountId, deckId, season: league.season, format: CareerLeagueBand.STANDARD.value };
    expect(await store.league.prepareDeck(goal)).toMatchObject({
      id: deckId,
      mainDeck: league.entry!.collection.decks[0]!.mainDeck,
    });
    const upgraded = (await store.getState(accountId)).league.entry!.collection;
    expect(upgraded.cards).toMatchObject({ "ST2-06": 5, "ST2-10": 3, "ST2-13": 4, "BT4-011": 1 });
    expect(upgraded.alternateArts).toEqual(original.alternateArts);
    expect((await store.getState(accountId)).league.entry!.collection).toEqual(upgraded);
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT4", amount: 1 });
    const saved = await store.getState(accountId);
    expect(saved.league.entry!.collection).toEqual({ ...upgraded, packs: { BT4: 1 } });
    expect(saved.profile!.collection).toEqual(profile!.collection);
    clock += seasonMs;
    const merged = (await store.getState(accountId)).profile!.collection;
    expect(merged.cards["ST2-06"]).toBe(7);
    expect((await store.getState(accountId)).profile!.collection).toEqual(merged);
  });

  it("leaves edited and borrowed Gabumon lists alone", async () => {
    const starter = CareerStarter.GABUMON;
    await store.start({ accountId, starter: starter.value });
    await completeCareerJourney({ accounts, accountId });
    await store.league.join({ season: store.league.getSeason(), accountId, starter: starter.value });
    const { league } = await store.getState(accountId);
    const { id: deckId, updatedAt: now } = league.entry!.collection.decks[0]!;
    const original = createCareerStarterCollection({ starter, deckId, now });
    const scope = getCareerScopeKey({ scope: CareerScope.LEAGUE.value, season: league.season });
    const edited = { ...original, decks: [{ ...original.decks[0]!, updatedAt: now + 1 }] };
    await careerRecords.saveCollection({ db: accounts.pool, accountId, scope, collection: edited });
    expect((await store.getState(accountId)).league.entry!.collection).toEqual(edited);
    await accounts.pool.query("UPDATE career_league_entries SET starter=$1 WHERE account_id=$2", [
      CareerScope.JOURNEY.value,
      accountId,
    ]);
    await careerRecords.saveCollection({ db: accounts.pool, accountId, scope, collection: original });
    expect((await store.getState(accountId)).league.entry!.collection).toEqual(original);
  });

  it("sums up missions, currency and the Ranked entry for the site Home", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    await completeCareerJourney({ accounts, accountId });
    await store.league.join({ season: store.league.getSeason(), accountId, starter: CareerStarter.GABUMON.value });
    const { profile, league } = await store.getState(accountId);
    expect(await store.getProgress(accountId)).toEqual({
      victories: profile!.victories,
      starter: "agumon",
      bits: profile!.bits,
      data: profile!.data,
      packCount: Object.values(profile!.collection.packs).reduce((sum, count) => sum + count, 0),
      missions: profile!.missions,
      league: {
        rating: careerEconomy.leagueStartingRating,
        decks: [{ id: league.entry!.collection.decks[0]!.id, band: "standard" }],
      },
    });
  });

  it("starts paying missions after Palmon joins and pays each one once a day", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winBattle("palmon");
    expect((await store.getState(accountId)).profile!.missions.every((mission) => !mission.paid)).toBe(true);
    await winBattle("agumon");
    await winBattle("kunemon");
    const { profile } = await store.getState(accountId);
    expect(profile!.bits).toBe(700);
    expect(profile!.missions.find((mission) => mission.mission === "three-wins")!.progress).toBe(2);
    clock += 24 * 60 * 60 * 1000;
    expect((await store.getState(accountId)).profile!.missions.every((mission) => mission.progress === 0)).toBe(true);
  });

  it("opens the lab with Drimogemon and turns spare cards into data at half the cost", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await expect(
      store.dismantleCards({ accountId, cards: { "ST1-02": 1 }, expectedOwned: { "ST1-02": 4 } }),
    ).rejects.toThrow("locked");
    await winForest();
    await winBattle("drimogemon");
    const starter = (await store.getState(accountId)).profile!.collection.decks[0]!;
    await expect(
      store.dismantleCards({ accountId, cards: { "ST1-02": 1 }, expectedOwned: { "ST1-02": 4 } }),
    ).rejects.toThrow("no-cards");
    await expect(
      store.dismantleCards({ accountId, cards: { "ST1-01": 1 }, expectedOwned: { "ST1-01": 4 } }),
    ).rejects.toThrow("no-cards");
    await store.deleteDeck({
      accountId,
      id: starter.id,
      expectedDeck: snapshot(starter),
      scope: CareerScope.JOURNEY.value,
    });
    await store.dismantleCards({ accountId, cards: { "ST1-02": 2 }, expectedOwned: { "ST1-02": 4 } });
    expect((await store.getState(accountId)).profile!.data).toBe(140);
    await expect(
      store.dismantleCards({ accountId, cards: { "ST1-02": 3 }, expectedOwned: { "ST1-02": 2 } }),
    ).rejects.toThrow("no-cards");
    await expect(
      store.dismantleCards({ accountId, cards: { "ST1-02": 0.5 }, expectedOwned: { "ST1-02": 2 } }),
    ).rejects.toThrow("invalid");
    await store.craftCards({ accountId, cards: { "BT1-009": 3 }, expectedOwned: { "BT1-009": 0 } });
    await expect(store.craftCard({ accountId, expectedOwned: 3, cardId: "BT1-009" })).rejects.toThrow(
      "not-enough-data",
    );
    await expect(store.craftCard({ accountId, expectedOwned: 0, cardId: "BT9-055" })).rejects.toThrow("locked");
    const { profile } = await store.getState(accountId);
    expect(profile!.data).toBe(20);
    expect(profile!.collection.cards["BT1-009"]).toBe(3);
  });
});

describe("dismantling individual printings", () => {
  beforeEach(async () => {
    store = new CareerStore(accounts, { now: () => clock, random: () => 0 });
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    await winBattle("drimogemon");
  });

  it("remembers the art from a pack, values it twice and never substitutes a regular copy", async () => {
    const request = { accountId, cards: { "BT4-011_P1": 1 }, expectedOwned: { "BT4-011_P1": 1 } };
    await expect(store.dismantleCards({ ...request, expectedOwned: {} })).rejects.toThrow("no-cards");
    await store.openPacks({ accountId, scope: CareerScope.JOURNEY.value, productId: "BT4", amount: 1 });
    const before = (await store.getState(accountId)).profile!;
    expect(before.collection.alternateArts).toEqual({ "BT4-011_P1": 1 });
    expect(before.collection.cards["BT4-011"]).toBe(1);
    await expect(
      store.dismantleCards({ accountId, cards: { "BT4-011": 1 }, expectedOwned: request.expectedOwned }),
    ).rejects.toThrow("no-cards");
    await expect(
      store.dismantleCards({ accountId, cards: { "BT4-011_P999": 1 }, expectedOwned: request.expectedOwned }),
    ).rejects.toThrow("invalid");
    await store.dismantleCards(request);
    await store.craftCard({ accountId, expectedOwned: 0, cardId: "BT4-011" });
    await expect(store.dismantleCards(request)).rejects.toThrow("collection-changed");
    const after = (await store.getState(accountId)).profile!;
    expect(after.collection.alternateArts).toBeUndefined();
    expect(after.collection.cards["BT4-011"]).toBe(1);
    expect(after.data).toBe(before.data);
    await store.dismantleCards({ accountId, cards: { "BT4-011": 1 }, expectedOwned: { "BT4-011": 1 } });
    expect((await store.getState(accountId)).profile!.data).toBe(before.data + 40);
  });

  it("reserves copies across arts and refuses the whole batch when it would break a saved deck", async () => {
    await store.openPacks({ accountId, scope: CareerScope.JOURNEY.value, productId: "BT4", amount: 1 });
    await accounts.pool.query("UPDATE career_profiles SET data=80 WHERE account_id=$1", [accountId]);
    await store.craftCard({ accountId, expectedOwned: 1, cardId: "BT4-011" });
    const deck = { name: "Keep", mainDeck: ["BT4-011"], eggDeck: [] };
    await store.saveDeck({ accountId, scope: CareerScope.JOURNEY.value, deck });
    await store.saveDeck({ accountId, scope: CareerScope.JOURNEY.value, deck });
    const before = (await store.getState(accountId)).profile!;
    const both = { "BT4-011_P1": 1, "BT4-011": 1 };
    await expect(store.dismantleCards({ accountId, cards: both, expectedOwned: both })).rejects.toThrow("no-cards");
    expect((await store.getState(accountId)).profile).toEqual(before);
    await store.dismantleCards({ accountId, cards: { "BT4-011": 1 }, expectedOwned: both });
    const after = (await store.getState(accountId)).profile!;
    expect(after.data).toBe(40);
    expect(after.collection.alternateArts).toEqual({ "BT4-011_P1": 1 });
    expect(after.collection.cards["BT4-011"]).toBe(1);
  });

  it("brings earned Ranked arts into Journey exactly once without duplicating the loan", async () => {
    const original = (await store.getState(accountId)).profile!.collection.decks[0]!;
    await completeCareerJourney({ accounts, accountId });
    await store.league.join({
      season: store.league.getSeason(),
      accountId,
      deckId: original.id,
      expectedDeck: snapshot(original),
    });
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT4", amount: 2 });
    await store.openPacks({
      accountId,
      scope: CareerScope.LEAGUE.value,
      season: store.league.getSeason(),
      productId: "BT4",
      amount: 2,
    });
    await store.openPacks({ accountId, scope: CareerScope.JOURNEY.value, productId: "BT4", amount: 1 });
    clock += seasonMs;
    const after = (await store.getState(accountId)).profile!.collection;
    expect(after.alternateArts).toEqual({ "BT4-011_P1": 3 });
    expect(after.cards["BT4-011"]).toBe(3);
    expect(after.cards["ST1-02"]).toBe(4);
    expect((await store.getState(accountId)).profile!.collection).toEqual(after);
  });
});

describe("saving a career deck", () => {
  it("checks all main and egg copies before creating or replacing a deck", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    const { collection } = (await store.getState(accountId)).profile!;
    const scope = CareerScope.JOURNEY.value;
    const deck = { name: "Draft", mainDeck: ["ST1-11", "ST1-11"], eggDeck: ["ST1-01"] };
    const extra = { ...deck, mainDeck: [...deck.mainDeck, "ST1-11"] };
    await expect(store.saveDeck({ accountId, scope, deck: extra })).rejects.toThrow("no-cards");
    const id = await store.saveDeck({ accountId, scope, deck });
    const missingEgg = { ...deck, eggDeck: ["ST2-01"] };
    await expect(store.saveDeck({ accountId, scope, id, deck: missingEgg })).rejects.toThrow("no-cards");
    const after = (await store.getState(accountId)).profile!.collection;
    expect(after.decks).toEqual([...collection.decks, expect.objectContaining({ ...deck, id })]);
  });

  it("does not use the journey inventory to save a league deck", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    await completeCareerJourney({ accounts, accountId });
    await store.league.join({ season: store.league.getSeason(), accountId, starter: CareerStarter.GABUMON.value });
    const deck = { name: "Draft", mainDeck: ["ST1-11"], eggDeck: [] };
    await expect(
      store.saveDeck({ accountId, scope: CareerScope.LEAGUE.value, season: store.league.getSeason(), deck }),
    ).rejects.toThrow("no-cards");
  });
});

describe("joining Ranked with an owned deck", () => {
  beforeEach(async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId });
  });

  it("crafts final-set cards and sells the final starters without offering an incomplete pack", async () => {
    await accounts.pool.query("UPDATE career_profiles SET data=10000, bits=3000 WHERE account_id=$1", [accountId]);
    await store.craftCards({
      accountId,
      cards: { "BT27-002": 1, "LM-063": 1 },
      expectedOwned: { "BT27-002": 0, "LM-063": 0 },
    });
    await expect(store.craftCard({ accountId, expectedOwned: 0, cardId: "ST25-01" })).rejects.toThrow("locked");
    await store.buyStarter({ accountId, starter: CareerShopStarter.ST25.value });
    await store.buyStarter({ accountId, starter: CareerShopStarter.ST26.value });
    const { profile } = await store.getState(accountId);
    expect(profile!.collection.cards).toMatchObject({ "BT27-002": 1, "LM-063": 1, "ST25-01": 4, "ST26-01": 4 });
    await expect(store.buyPacks({ accountId, productId: "BT27", amount: 1 })).rejects.toThrow("locked");
    await store.league.join({ season: store.league.getSeason(), accountId, starter: CareerStarter.AGUMON.value });
    await expect(
      store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT27", amount: 1 }),
    ).rejects.toThrow("locked");
  });

  it("skips a returned deck if the player dismantled a borrowed card, preserving earned rewards", async () => {
    const original = (await store.getState(accountId)).profile!.collection.decks[0]!;
    await store.league.join({
      season: store.league.getSeason(),
      accountId,
      deckId: original.id,
      expectedDeck: snapshot(original),
    });
    const copy = (await store.getState(accountId)).league.entry!.collection.decks[0]!;
    await store.saveDeck({
      accountId,
      scope: CareerScope.LEAGUE.value,
      season: store.league.getSeason(),
      id: copy.id,
      expectedDeck: snapshot(copy),
      deck: { ...copy, name: "New name" },
    });
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT5", amount: 1 });
    await store.deleteDeck({
      accountId,
      scope: CareerScope.JOURNEY.value,
      expectedDeck: snapshot(original),
      id: original.id,
    });
    await store.dismantleCards({ accountId, cards: { "ST1-02": 1 }, expectedOwned: { "ST1-02": 4 } });
    clock += seasonMs;
    const { collection } = (await store.getState(accountId)).profile!;
    expect(collection.decks).toEqual([]);
    expect(collection.cards["ST1-02"]).toBe(3);
    expect(collection.packs.BT5).toBe(2);
  });

  it("skips borrowed and copied lists that only reordered their cards", async () => {
    const original = (await store.getState(accountId)).profile!.collection.decks[0]!;
    await store.league.join({
      season: store.league.getSeason(),
      accountId,
      deckId: original.id,
      expectedDeck: snapshot(original),
    });
    const copy = (await store.getState(accountId)).league.entry!.collection.decks[0]!;
    const deck = { ...copy, mainDeck: [...copy.mainDeck].reverse() };
    const scope = CareerScope.LEAGUE.value;
    await store.saveDeck({
      accountId,
      scope,
      season: store.league.getSeason(),
      id: copy.id,
      expectedDeck: snapshot(copy),
      deck,
    });
    await store.saveDeck({ accountId, scope, season: store.league.getSeason(), deck });
    clock += seasonMs;
    expect((await store.getState(accountId)).profile!.collection.decks).toEqual([original]);
  });

  it("plays a separate copy and transfers only the earned cards and sealed packs once", async () => {
    const { collection } = (await store.getState(accountId)).profile!;
    const original = collection.decks[0]!;
    const deckId = await store.saveDeck({
      accountId,
      scope: CareerScope.JOURNEY.value,
      deck: { ...original, name: "My build" },
    });
    await store.league.join({
      season: store.league.getSeason(),
      accountId,
      deckId,
      expectedDeck: { ...snapshot(original), name: "My build" },
    });
    const entry = (await store.getState(accountId)).league.entry!;
    const copy = entry.collection.decks[0]!;
    expect(entry).toMatchObject({ starter: null, packsLeft: 12 });
    expect(copy.id).not.toBe(deckId);
    expect(
      await store.league.prepareDeck({
        accountId,
        season: store.league.getSeason(),
        deckId: copy.id,
        format: CareerLeagueBand.STANDARD.value,
      }),
    ).toMatchObject({
      name: "My build",
      mainDeck: original.mainDeck,
      eggDeck: original.eggDeck,
    });
    await expect(
      store.league.join({
        season: store.league.getSeason(),
        accountId,
        deckId,
        expectedDeck: { ...snapshot(original), name: "My build" },
      }),
    ).rejects.toThrow("already-owned");
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT5", amount: 2 });
    const { packs } = await store.openPacks({
      accountId,
      scope: CareerScope.LEAGUE.value,
      season: store.league.getSeason(),
      productId: "BT5",
      amount: 1,
    });
    const cards = { ...collection.cards };
    for (const { cardId } of packs.flat()) {
      cards[cardId] = (cards[cardId] ?? 0) + 1;
    }
    clock += seasonMs;
    const after = (await store.getState(accountId)).profile!.collection;
    expect(after.cards).toEqual(cards);
    expect(after.packs).toEqual({ ...collection.packs, BT5: 2 });
    expect(after.decks.map(({ id }) => id)).toEqual([original.id, deckId]);
    expect((await store.getState(accountId)).profile!.collection).toEqual(after);
  });

  it("lets the player edit an eligible account deck in Ranked without changing either original", async () => {
    const { collection } = (await store.getState(accountId)).profile!;
    const { mainDeck, eggDeck } = collection.decks[0]!;
    const saved = await accounts.saveDeck(accountId, { name: "Saved", mainDeck, eggDeck });
    await store.league.join({
      season: store.league.getSeason(),
      accountId,
      accountDeckId: saved.id,
      expectedDeck: { name: "Saved", mainDeck, eggDeck },
    });
    const copy = (await store.getState(accountId)).league.entry!.collection.decks[0]!;
    expect(copy).toMatchObject({ name: "Saved", mainDeck, eggDeck });
    await store.saveDeck({
      accountId,
      scope: CareerScope.LEAGUE.value,
      season: store.league.getSeason(),
      id: copy.id,
      expectedDeck: snapshot(copy),
      deck: { ...copy, name: "Season build" },
    });
    expect((await accounts.decks(accountId))[0]!.name).toBe("Saved");
    expect((await store.getState(accountId)).profile!.collection).toEqual(collection);
    clock += seasonMs;
    const after = (await store.getState(accountId)).profile!.collection;
    expect(after.cards).toEqual(collection.cards);
    expect(after.decks[1]!.name).toBe("Season build");
  });

  it("rejects incomplete, foreign, ambiguous and unowned lists without enrolling the player", async () => {
    const { mainDeck, eggDeck } = (await store.getState(accountId)).profile!.collection.decks[0]!;
    const deckId = await store.saveDeck({
      accountId,
      scope: CareerScope.JOURNEY.value,
      deck: { name: "Draft", mainDeck: mainDeck.slice(1), eggDeck },
    });
    const other = await accounts.accountForIdentity("discord", "other", "Other");
    const foreign = await accounts.saveDeck(other.id, { name: "Other", mainDeck, eggDeck });
    const missing = await accounts.saveDeck(accountId, { name: "Unknown egg", mainDeck, eggDeck: ["ST2-01"] });
    for (const choice of [
      { deckId },
      { deckId: "missing" },
      { starter: CareerStarter.AGUMON.value, deckId },
      { accountDeckId: foreign.id },
      { accountDeckId: missing.id },
    ]) {
      await expect(store.league.join({ season: store.league.getSeason(), accountId, ...choice })).rejects.toThrow(
        "invalid",
      );
    }
    expect((await store.getState(accountId)).league.entry).toBeNull();
  });
});

describe("creating many cards at once", () => {
  async function openLab(data: number) {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    await winBattle("drimogemon");
    await accounts.pool.query("UPDATE career_profiles SET data=$2 WHERE account_id=$1", [accountId, data]);
    return (await store.getState(accountId)).profile!;
  }

  it("checks for a free slot under the collection lock when crafting for a new deck", async () => {
    const { collection } = await openLab(1000);
    const decks = Array.from({ length: careerDeckLimits.decksPerCollection }, (_, index) => ({
      ...collection.decks[0]!,
      id: String(index),
    }));
    await careerRecords.saveCollection({
      db: accounts.pool,
      accountId,
      scope: CareerScope.JOURNEY.value,
      collection: { ...collection, decks },
    });
    const before = (await store.getState(accountId)).profile;
    const order = { accountId, cards: { "BT1-009": 1 }, expectedOwned: { "BT1-009": 0 } };
    await expect(store.craftCards({ ...order, requiresDeckSlot: true })).rejects.toThrow("deck-limit");
    expect((await store.getState(accountId)).profile).toEqual(before);
    await store.craftCards(order);
    expect((await store.getState(accountId)).profile!.collection.cards["BT1-009"]).toBe(1);
  });

  it("charges the total and adds every copy", async () => {
    const { collection } = await openLab(1000);
    const cost = 3 * getCareerCraftCost({ cardId: "BT1-009" })! + getCareerCraftCost({ cardId: "BT1-010" })!;
    await store.craftCards({
      accountId,
      cards: { "BT1-009": 3, "BT1-010": 1 },
      expectedOwned: { "BT1-009": 0, "BT1-010": 0 },
    });
    const { profile } = await store.getState(accountId);
    expect(profile!.data).toBe(1000 - cost);
    expect(profile!.collection.cards["BT1-009"]).toBe((collection.cards["BT1-009"] ?? 0) + 3);
    expect(profile!.collection.cards["BT1-010"]).toBe((collection.cards["BT1-010"] ?? 0) + 1);
  });

  it("allows an unlocked promo alone and in the same order as regular cards", async () => {
    await openLab(640);
    await store.craftCard({ accountId, expectedOwned: 0, cardId: "P-001" });
    await store.craftCards({
      accountId,
      cards: { "P-001": 2, "BT1-009": 1 },
      expectedOwned: { "P-001": 1, "BT1-009": 0 },
    });
    const { profile } = await store.getState(accountId);
    expect(profile!.data).toBe(0);
    expect(profile!.collection.cards["P-001"]).toBe(3);
  });

  it("does not charge twice when a second tab confirms the same missing cards", async () => {
    const { collection } = await openLab(1000);
    const order = {
      accountId,
      cards: { "BT1-009": 1, "BT1-010": 1 },
      expectedOwned: { "BT1-009": collection.cards["BT1-009"] ?? 0, "BT1-010": collection.cards["BT1-010"] ?? 0 },
    };
    await store.craftCards(order);
    const after = (await store.getState(accountId)).profile;
    await expect(store.craftCards(order)).rejects.toThrow("already-owned");
    expect((await store.getState(accountId)).profile).toEqual(after);
  });

  it("refuses a list passed as a single card ID", async () => {
    const before = await openLab(1000);
    await expect(store.craftCard({ accountId, expectedOwned: 0, cardId: ["BT1-009"] })).rejects.toThrow("invalid");
    expect((await store.getState(accountId)).profile).toEqual(before);
  });

  it.each([
    ["one card is locked", { "BT1-009": 1, "BT9-055": 1 }, "locked"],
    ["one promo is from a later set", { "P-001": 1, "P-105": 1 }, "locked"],
    ["the total costs too much", { "P-001": 4, "P-002": 2 }, "not-enough-data"],
    ["one amount exceeds the copy limit", { "BT1-009": 1, "BT1-010": 5 }, "already-owned"],
    ["an amount is not a whole number", { "BT1-009": 1, "BT1-010": 0.5 }, "invalid"],
    ["an amount is negative", { "BT1-009": 1, "BT1-010": -1 }, "invalid"],
    ["the list is empty", {}, "invalid"],
    ["the list is not a list", "BT1-009", "invalid"],
    ["the counts are an array", [1], "invalid"],
  ])("creates and charges nothing when %s", async (_reason, cards, error) => {
    const before = await openLab(1000);
    const expectedOwned = Object.fromEntries(Object.keys(cards).map((id) => [id, before.collection.cards[id] ?? 0]));
    await expect(store.craftCards({ accountId, cards, expectedOwned })).rejects.toThrow(error);
    expect((await store.getState(accountId)).profile).toEqual(before);
  });

  it("stays closed until the Lab opens", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await expect(
      store.craftCards({ accountId, cards: { "BT1-009": 1 }, expectedOwned: { "BT1-009": 0 } }),
    ).rejects.toThrow("locked");
  });
});

describe("career battle decks", () => {
  it("loads the saved deck and refuses closed foes, unknown decks and cards the player lost", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    const deckId = (await store.getState(accountId)).profile!.collection.decks[0]!.id;
    expect(await battles.prepareDeck({ accountId, foeId: "agumon", deckId })).toMatchObject({
      name: "Agumon, Gaia Red",
    });
    expect(await battles.prepareDeck({ accountId, foeId: "greymon", deckId })).toBeUndefined();
    expect(await battles.prepareDeck({ accountId, foeId: "agumon", deckId: "other" })).toBeUndefined();
    await winForest();
    await winBattle("drimogemon");
    const { cards } = (await store.getState(accountId)).profile!.collection;
    await accounts.pool.query("UPDATE career_collections SET cards=$2 WHERE account_id=$1 AND scope=$3", [
      accountId,
      JSON.stringify({ ...cards, "ST1-11": 1 }),
      CareerScope.JOURNEY.value,
    ]);
    expect(await battles.prepareDeck({ accountId, foeId: "agumon", deckId })).toBeUndefined();
  });

  it("lends the deck of a recruited foe only", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    expect(await battles.prepareDeck({ accountId, foeId: "palmon", deckId: "loan:agumon" })).toBeUndefined();
    await winBattle("agumon");
    expect(await battles.prepareDeck({ accountId, foeId: "palmon", deckId: "loan:agumon" })).toMatchObject({
      name: "Agumon",
    });
  });
});

describe("career league", () => {
  let rivalId: string;

  beforeEach(async () => {
    rivalId = (await accounts.accountForIdentity("discord", "rival", "Rival")).id;
    for (const id of [accountId, rivalId]) {
      await store.start({ accountId: id, starter: CareerStarter.AGUMON.value });
      await completeCareerJourney({ accounts, accountId: id });
      await store.league.join({
        season: store.league.getSeason(),
        accountId: id,
        starter: CareerStarter.GABUMON.value,
      });
    }
  });

  it("starts from a separate collection and hands out twelve boosters", async () => {
    const { league, profile } = await store.getState(accountId);
    expect(league.entry).toMatchObject({ starter: "gabumon", rating: 1000, packsLeft: 12 });
    expect(league.entry!.collection.cards["ST2-11"]).toBe(2);
    expect(profile!.collection.cards["ST2-11"]).toBeUndefined();
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT5", amount: 1 });
    await expect(
      store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "unknown", amount: 1 }),
    ).rejects.toThrow("locked");
    const { state } = await store.openPacks({
      accountId,
      scope: CareerScope.LEAGUE.value,
      season: store.league.getSeason(),
      productId: "BT5",
      amount: 1,
    });
    expect(state.league.entry!.packsLeft).toBe(11);
    expect(state.profile!.collection.packs.BT5).toBe(1);
  });

  it("preserves a previous entry while access to it is locked", async () => {
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT5", amount: 1 });
    const { entry } = (await store.getState(accountId)).league;
    const deckId = entry!.collection.decks[0]!.id;
    await accounts.pool.query("DELETE FROM career_battles WHERE account_id=$1 AND foe_id=$2", [
      accountId,
      "susanoomon",
    ]);
    expect((await store.getState(accountId)).league).toMatchObject({ entry: null, standings: [] });
    expect((await store.getProgress(accountId)).league).toBeNull();
    expect((await store.getState(rivalId)).league.standings).toMatchObject([{ isSelf: true, place: 1 }]);
    expect(
      await store.league.prepareDeck({
        accountId,
        season: store.league.getSeason(),
        deckId,
        format: CareerLeagueBand.STANDARD.value,
      }),
    ).toBeUndefined();
    await expect(
      store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT5", amount: 1 }),
    ).rejects.toThrow("locked");
    await expect(
      store.openPacks({
        accountId,
        scope: CareerScope.LEAGUE.value,
        season: store.league.getSeason(),
        productId: "BT5",
        amount: 1,
      }),
    ).rejects.toThrow("locked");
    await winBattle("susanoomon");
    expect((await store.getState(accountId)).league.entry).toEqual(entry);
  });

  it("refuses a thirteenth booster in the first week", async () => {
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT4", amount: 10 });
    await expect(
      store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT4", amount: 3 }),
    ).rejects.toThrow("no-packs");
    await store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT5", amount: 2 });
    await expect(
      store.league.claimPacks({ season: store.league.getSeason(), accountId, productId: "BT4", amount: 1 }),
    ).rejects.toThrow("no-packs");
    expect((await store.getState(accountId)).league.entry!.collection.packs).toEqual({ BT4: 10, BT5: 2 });
  });

  it("ignores results from retired queues", async () => {
    await store.league.recordMatch({
      matchId: "historical",
      season: 1,
      format: CareerLeagueBand.BT5.value,
      accountIds: [rivalId, accountId],
      winnerAccountId: accountId,
      turnCount: 8,
    });
    expect((await store.getState(accountId)).league.entry).toMatchObject({ rating: 1000, wins: 0 });
  });

  it("rates each match once and stops rating the same pair after three games a day", async () => {
    const play = (matchId: string) =>
      store.league.recordMatch({
        matchId,
        season: 1,
        format: CareerLeagueBand.STANDARD.value,
        accountIds: [rivalId, accountId],
        winnerAccountId: accountId,
        turnCount: 8,
      });
    await play("one");
    await play("one");
    expect((await store.getState(accountId)).league.entry).toMatchObject({ rating: 1016, wins: 1, losses: 0 });
    expect((await store.getState(rivalId)).league.entry).toMatchObject({ rating: 984, wins: 0, losses: 1 });
    await play("two");
    await play("three");
    const rated = (await store.getState(accountId)).league.entry!.rating;
    await play("four");
    const { league } = await store.getState(accountId);
    expect(league.entry).toMatchObject({ rating: rated, wins: 4 });
    expect(league.standings.map((standing) => standing.displayName)).toEqual(["Tamer", "Rival"]);
    expect(league.standings[0]!.isSelf).toBe(true);
  });

  it("shows the chosen avatar and keeps hidden provider pictures out of the standings", async () => {
    const picture = "https://example.test/picture.png";
    await accounts.setAvatarUrl(accountId, picture);
    await accounts.setAvatarUrl(rivalId, picture);
    await accounts.updateAvatar(rivalId, "greymon");
    const first = (await store.getState(accountId)).league;
    expect(first.standings[0]).toMatchObject({ avatarId: null, avatarUrl: picture });
    expect(first.standings[1]).toMatchObject({ avatarId: "greymon", avatarUrl: null });
    await accounts.updateAvatar(accountId, INITIALS_AVATAR);
    await accounts.setAvatarImage(rivalId, { bytes: Buffer.from("picture"), contentType: "image/png" });
    const next = (await store.getState(rivalId)).league;
    expect(next.standings[0]).toMatchObject({ avatarId: null, avatarUrl: null });
    expect(next.standings[1]).toMatchObject({ avatarId: null, avatarUrl: `/account/avatar/${rivalId}/image?v=1` });
  });

  it("ranks a tied player below the top 50 by wins and then join time", async () => {
    await accounts.updateAvatar(rivalId, "tyrannomon");
    const locked = await accounts.accountForIdentity("discord", "locked", "Locked");
    await completeCareerJourney({ accounts, accountId: locked.id, except: "etemon" });
    await accounts.pool.query(
      "INSERT INTO career_league_entries (season, account_id, starter, rating, joined_at) VALUES (1, $1, $2, $3, $4)",
      [locked.id, CareerStarter.AGUMON.value, careerEconomy.leagueStartingRating + 100, clock],
    );
    for (let index = 0; index < 50; index++) {
      const opponent = await accounts.accountForIdentity("discord", `player-${index}`, `Player ${index}`);
      await completeCareerJourney({ accounts, accountId: opponent.id });
      await accounts.pool.query(
        "INSERT INTO career_league_entries (season, account_id, starter, rating, wins, joined_at) VALUES (1, $1, $2, $3, $4, $5)",
        [opponent.id, "agumon", careerEconomy.leagueStartingRating, index < 49 ? 1 : 0, clock + index],
      );
    }
    const { standings } = (await store.getState(rivalId)).league;
    expect(standings).toHaveLength(51);
    expect(standings.at(-2)).toMatchObject({ place: 50, displayName: "Tamer" });
    expect(standings.at(-1)).toMatchObject({ place: 51, displayName: "Rival", isSelf: true, avatarId: "tyrannomon" });
  });

  it("moves the league cards to the collection once when the season ends", async () => {
    clock += seasonMs;
    const first = await store.getState(accountId);
    expect(first.profile!.mergedSeason).toBe(1);
    expect(first.profile!.collection.cards["ST2-11"]).toBe(2);
    expect(first.league).toMatchObject({ season: 2, entry: null });
    const second = await store.getState(accountId);
    expect(second.profile!.mergedSeason).toBeNull();
    expect(second.profile!.collection.cards["ST2-11"]).toBe(2);
  });

  it("accepts only Standard for Ranked, including decks made of early sets", async () => {
    const deckId = (await store.getState(accountId)).league.entry!.collection.decks[0]!.id;
    expect(
      await store.league.prepareDeck({
        accountId,
        season: store.league.getSeason(),
        deckId,
        format: CareerLeagueBand.STANDARD.value,
      }),
    ).toMatchObject({ id: deckId });
    expect(
      await store.league.prepareDeck({
        accountId,
        season: store.league.getSeason(),
        deckId: "missing",
        format: CareerLeagueBand.STANDARD.value,
      }),
    ).toBeUndefined();
    expect(
      await store.league.prepareDeck({
        accountId,
        season: store.league.getSeason(),
        deckId,
        format: CareerLeagueBand.BT5.value,
      }),
    ).toBeUndefined();
    expect(
      await store.league.prepareDeck({ accountId, season: store.league.getSeason(), deckId, format: "BT9" }),
    ).toBeUndefined();
  });
});
