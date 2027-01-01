import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { careerRecords } from "#api/career/careerRecords";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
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

beforeEach(async () => {
  clock = Date.UTC(2026, 11, 21, 0, 1);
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
    const open = (productId: string, amount: number) => store.openPacks({ accountId, productId, amount });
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

  it("adds each boss bonus to future wins only, and to a rematch only up to the region of that rival", async () => {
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
    expect(next.lastReward).toMatchObject({ firstWin: true, bits: 850, data: 100 });
    await winBattle("agumon", { matchId: "loss", won: false });
    const loss = (await store.getState(accountId)).profile!;
    expect(loss.data).toBe(300);
    expect(loss.lastReward).toMatchObject({ bits: 50, data: 0, packs: {} });
    await winBattle("palmon", { matchId: "again" });
    const final = (await store.getState(accountId)).profile!;
    expect(final.lastReward).toMatchObject({ bits: 250, data: 100 });
    expect(final.data).toBe(400);
  });

  it("starts the completed Journey payout on the next win and pays the same match only once", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId, except: "susanoomon" });
    await winBattle("agumon");
    expect((await store.getState(accountId)).profile!.lastReward).toMatchObject({ bits: 450, data: 100 });
    await winBattle("susanoomon");
    const completed = (await store.getState(accountId)).profile!;
    expect(completed.lastReward).toMatchObject({ firstWin: true, bits: 1550, data: 1500 });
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
      bits: 550,
      missionBits: 300,
      data: 100,
    });
    expect(Object.values(bonus.lastReward!.packs)).toEqual([1]);
    expect(bonus.bits).toBe(lost.bits + 550);
    expect(bonus.data).toBe(lost.data + 100);
    await winBattle("susanoomon", { matchId: "fourth-win" });
    const repeat = (await store.getState(accountId)).profile!;
    expect(repeat.lastReward).toMatchObject({ bits: 1500, data: 3000, packs: {} });
    expect(repeat.bits).toBe(bonus.bits + 1500);
    expect(repeat.data).toBe(bonus.data + 3000);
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

  it("lets the player take five boosters of one open collection after a boss", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    const before = (await store.getState(accountId)).profile!;
    expect(before.choice).toEqual({ foeId: "greymon" });
    const reward = { accountId, foeId: "greymon", productId: "BT6" };
    await store.choosePacks(reward);
    await expect(store.choosePacks(reward)).rejects.toThrow("collection-changed");
    const after = (await store.getState(accountId)).profile!;
    expect(after.choice).toBeNull();
    const { BT6: owned = 0, ...others } = before.collection.packs;
    expect(after.collection.packs).toEqual({ ...others, BT6: owned + 5 });
    expect(after.collection.cards).toEqual(before.collection.cards);
    expect(after.bits).toBe(before.bits);
  });

  it.each(["BT7", "unknown", "constructor", undefined, ["BT6"]])(
    "keeps the boss reward waiting when the player asks for %j",
    async (productId) => {
      await store.start({ accountId, starter: CareerStarter.AGUMON.value });
      await winForest();
      const before = await store.getState(accountId);
      await expect(store.choosePacks({ accountId, foeId: "greymon", productId })).rejects.toThrow("locked");
      expect(await store.getState(accountId)).toEqual(before);
    },
  );

  it.each(["agumon", "meteormon", undefined])("pays nothing for %j, which has no reward waiting", async (foeId) => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    const before = await store.getState(accountId);
    await expect(store.choosePacks({ accountId, foeId, productId: "BT6" })).rejects.toThrow("collection-changed");
    expect(await store.getState(accountId)).toEqual(before);
  });

  it("offers every open collection for a boss while drawing the other boosters from the most recent sets", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId, except: "susanoomon" });
    battles = new CareerBattleStore(accounts, { now: () => clock, random: () => 0 });
    await winBattle("susanoomon");
    const { profile } = await store.getState(accountId);
    const recent = getCareerPrizeProducts({ victories: profile!.victories.filter((id) => id !== "susanoomon") });
    expect(profile!.lastReward!.packs).toEqual({ [recent[0]!]: 4 });
    const oldest = "BT01-03-V1";
    expect(recent).not.toContain(oldest);
    await store.choosePacks({ accountId, foeId: "susanoomon", productId: oldest });
    const { collection } = (await store.getState(accountId)).profile!;
    expect(collection.packs[oldest]).toBe((profile!.collection.packs[oldest] ?? 0) + 5);
  });

  it("pays each waiting boss reward separately, in any order", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    for (const foeId of ["drimogemon", "meramon", "tyrannomon", "meteormon"]) {
      await winBattle(foeId);
    }
    const before = (await store.getState(accountId)).profile!;
    expect(before.choice).toEqual({ foeId: "meteormon" });
    await store.choosePacks({ accountId, foeId: "greymon", productId: "BT4" });
    expect((await store.getState(accountId)).profile!.choice).toEqual({ foeId: "meteormon" });
    await store.choosePacks({ accountId, foeId: "meteormon", productId: "BT4" });
    const after = (await store.getState(accountId)).profile!;
    expect(after.choice).toBeNull();
    expect(after.collection.packs.BT4).toBe((before.collection.packs.BT4 ?? 0) + 10);
  });

  it("turns a card choice saved by an older version into a booster choice", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    const choices = [{ foeId: "greymon", cardIds: ["BT1-010", "BT1-011", "BT1-012"] }];
    await accounts.pool.query("UPDATE career_profiles SET choices=$2 WHERE account_id=$1", [
      accountId,
      JSON.stringify(choices),
    ]);
    const before = (await store.getState(accountId)).profile!;
    expect(before.choice).toEqual({ foeId: "greymon" });
    await store.choosePacks({ accountId, foeId: "greymon", productId: "BT5" });
    const after = (await store.getState(accountId)).profile!;
    expect(after.choice).toBeNull();
    expect(after.collection.packs.BT5).toBe(6);
    expect(after.collection.cards).toEqual(before.collection.cards);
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
      await store.saveDeck({ accountId, deck });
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
    expect(profile!.collection.cards["ST2-11"]).toBe(3);
    expect(profile!.collection.decks).toHaveLength(2);
    await expect(store.buyStarter({ accountId, starter: CareerStarter.GABUMON.value })).rejects.toThrow(
      "already-owned",
    );
  });

  it("sums up missions and currency for the site Home", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winForest();
    await completeCareerJourney({ accounts, accountId });
    const { profile } = await store.getState(accountId);
    expect(await store.getProgress(accountId)).toEqual({
      victories: profile!.victories,
      starter: "agumon",
      bits: profile!.bits,
      data: profile!.data,
      packCount: Object.values(profile!.collection.packs).reduce((sum, count) => sum + count, 0),
      missions: profile!.missions,
    });
  });

  it("starts paying missions after Palmon joins and pays each one once a day", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await winBattle("palmon");
    expect((await store.getState(accountId)).profile!.missions.every((mission) => !mission.paid)).toBe(true);
    await winBattle("agumon");
    await winBattle("kunemon");
    const { profile } = await store.getState(accountId);
    expect(profile!.bits).toBe(200 * 3 + careerEconomy.easyMissionBits);
    expect(profile!.missions.find((mission) => mission.mission === "win-streak")!.progress).toBe(2);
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
    await store.openPacks({ accountId, productId: "BT4", amount: 1 });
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
    await store.openPacks({ accountId, productId: "BT4", amount: 1 });
    await accounts.pool.query("UPDATE career_profiles SET data=80 WHERE account_id=$1", [accountId]);
    await store.craftCard({ accountId, expectedOwned: 1, cardId: "BT4-011" });
    const deck = { name: "Keep", mainDeck: ["BT4-011"], eggDeck: [] };
    await store.saveDeck({ accountId, deck });
    await store.saveDeck({ accountId, deck });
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
});

describe("saving a career deck", () => {
  it("checks all main and egg copies before creating or replacing a deck", async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    const { collection } = (await store.getState(accountId)).profile!;
    const deck = { name: "Draft", mainDeck: ["ST1-11", "ST1-11"], eggDeck: ["ST1-01"] };
    const extra = { ...deck, mainDeck: [...deck.mainDeck, "ST1-11"] };
    await expect(store.saveDeck({ accountId, deck: extra })).rejects.toThrow("no-cards");
    const id = await store.saveDeck({ accountId, deck });
    const missingEgg = { ...deck, eggDeck: ["ST2-01"] };
    await expect(store.saveDeck({ accountId, id, deck: missingEgg })).rejects.toThrow("no-cards");
    const after = (await store.getState(accountId)).profile!.collection;
    expect(after.decks).toEqual([...collection.decks, expect.objectContaining({ ...deck, id })]);
  });
});

describe("after the last boss", () => {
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
    await accounts.pool.query("UPDATE career_collections SET cards=$2 WHERE account_id=$1", [
      accountId,
      JSON.stringify({ ...cards, "ST1-11": 1 }),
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
