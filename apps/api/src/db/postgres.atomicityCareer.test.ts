import { careerRecords } from "#api/career/careerRecords";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { randomUUID } from "node:crypto";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerBattleStore } from "#api/career/CareerBattleStore";
import { CareerStore } from "#api/career/CareerStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { CareerFriendStore } from "#api/career/players/CareerFriendStore";

const enabled = process.env.POSTGRES_TESTS === "1";
const connection = process.env.POSTGRES_TEST_URL;
const schema = `career_${randomUUID().replaceAll("-", "")}`;
const clock = { now: () => Date.UTC(2026, 11, 21, 0, 1) };

describe.skipIf(!enabled)("career transactions across connections", () => {
  let admin: Pool;
  let accounts: AccountStore;
  let otherAccounts: AccountStore;
  let career: CareerStore;
  let otherCareer: CareerStore;
  let accountId: string;

  beforeAll(async () => {
    if (!connection) {
      throw new Error("POSTGRES_TEST_URL required");
    }
    admin = new Pool({ connectionString: connection });
    await admin.query(`CREATE SCHEMA ${schema}`);
    accounts = new AccountStore(new Pool({ connectionString: connection, options: `-c search_path=${schema}` }));
    otherAccounts = new AccountStore(new Pool({ connectionString: connection, options: `-c search_path=${schema}` }));
    await accounts.ensureReady();
    career = new CareerStore(accounts, clock);
    otherCareer = new CareerStore(otherAccounts, clock);
  });

  beforeEach(async () => {
    accountId = (await accounts.accountForIdentity("discord", randomUUID(), "Tamer")).id;
    await career.start({ accountId, starter: CareerStarter.AGUMON.value });
  });

  afterAll(async () => {
    await Promise.all([accounts?.close(), otherAccounts?.close()]);
    await admin?.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin?.end();
  });

  function countFulfilled(results: readonly PromiseSettledResult<unknown>[]) {
    return results.filter((result) => result.status === "fulfilled").length;
  }

  it("keeps the winning starter and reports a conflict when two devices start together", async () => {
    const player = (await accounts.accountForIdentity("discord", randomUUID(), "New Tamer")).id;
    const starters = [CareerStarter.AGUMON, CareerStarter.GABUMON] as const;
    const results = await Promise.allSettled([
      career.start({ accountId: player, starter: starters[0].value }),
      otherCareer.start({ accountId: player, starter: starters[1].value }),
    ]);
    expect(countFulfilled(results)).toBe(1);
    expect(results.find(({ status }) => status === "rejected")).toMatchObject({
      reason: { status: 409, code: CareerErrorCode.ALREADY_OWNED.value },
    });
    const chosen = starters[results.findIndex(({ status }) => status === "fulfilled")]!;
    const { profile } = await career.getState(player);
    expect(profile!.starters).toEqual([chosen.value]);
    expect(profile!.collection.decks).toHaveLength(1);
    expect(profile!.collection.decks[0]!.mainDeck).toContain(chosen.coverCardId);
  });

  it("reads a boss reward, balance and booster choice from the same snapshot during a win", async () => {
    let now = clock.now();
    const battles = new CareerBattleStore(otherAccounts, { now: () => ++now });
    function win(foeId: string) {
      return battles.recordBattle({
        accountId,
        matchId: randomUUID(),
        foeId,
        won: true,
        mainDeck: getCareerFoeDeck({ foeId }).mainDeck,
        turnCount: 9,
        securityCount: 0,
      });
    }
    for (const foe of ["agumon", "palmon", "kunemon"]) {
      await win(foe);
    }
    const before = await career.getState(accountId);
    const readProfile = careerRecords.readProfile;
    const read = vi.spyOn(careerRecords, "readProfile").mockImplementationOnce(async (params) => {
      const profile = await readProfile(params);
      await win("greymon");
      return profile;
    });
    try {
      expect(await career.getState(accountId)).toEqual(before);
    } finally {
      read.mockRestore();
    }
    const { profile } = await career.getState(accountId);
    expect(profile!.lastReward?.foeId).toBe("greymon");
    expect(profile!.choice?.foeId).toBe("greymon");
    expect(profile!.bits).toBe(before.profile!.bits + profile!.lastReward!.bits);
  });

  it("opens a booster once when two devices open it at the same time", async () => {
    const order = { accountId, productId: "BT5", amount: 1 };
    const before = (await career.getState(accountId)).profile!.collection;
    const results = await Promise.allSettled([career.openPacks(order), otherCareer.openPacks(order)]);
    const after = (await career.getState(accountId)).profile!.collection;
    const countCards = (cards: Record<string, number>) => Object.values(cards).reduce((sum, count) => sum + count, 0);
    expect(countFulfilled(results)).toBe(1);
    expect(after.packs.BT5).toBeUndefined();
    expect(countCards(after.cards) - countCards(before.cards)).toBe(12);
  });

  it("pays each waiting boss reward once when two devices claim it at the same time", async () => {
    await accounts.pool.query("UPDATE career_profiles SET choices=$2 WHERE account_id=$1", [
      accountId,
      JSON.stringify([{ foeId: "meteormon" }, { foeId: "greymon" }]),
    ]);
    const claims = await Promise.allSettled([
      career.choosePacks({ accountId, foeId: "meteormon", productId: "BT5" }),
      otherCareer.choosePacks({ accountId, foeId: "meteormon", productId: "BT4" }),
    ]);
    expect(countFulfilled(claims)).toBe(1);
    expect(claims.find(({ status }) => status === "rejected")).toMatchObject({
      reason: { status: 409, code: CareerErrorCode.COLLECTION_CHANGED.value },
    });
    const { choice, collection } = (await career.getState(accountId)).profile!;
    expect(choice).toEqual({ foeId: "greymon" });
    const paid = claims[0]!.status === "fulfilled" ? { BT4: 1, BT5: 6 } : { BT4: 6, BT5: 1 };
    expect(collection.packs).toEqual({ "BT01-03-V1": 1, ...paid });
  });

  it("charges only once for two simultaneous confirmations of one crafting order", async () => {
    await completeCareerJourney({ accounts, accountId });
    await accounts.pool.query("UPDATE career_profiles SET data=1000 WHERE account_id=$1", [accountId]);
    const order = { accountId, cards: { "BT1-009": 1 }, expectedOwned: { "BT1-009": 0 }, requiresDeckSlot: true };
    const results = await Promise.allSettled([career.craftCards(order), otherCareer.craftCards(order)]);
    expect(countFulfilled(results)).toBe(1);
    const { profile } = await career.getState(accountId);
    expect(profile!.collection.cards["BT1-009"]).toBe(1);
    expect(profile!.data).toBe(960);
  });

  it("accepts only one edit of the same saved list across connections", async () => {
    const { id, name, mainDeck, eggDeck } = (await career.getState(accountId)).profile!.collection.decks[0]!;
    const expectedDeck = { name, mainDeck, eggDeck };
    const request = { accountId, id, expectedDeck };
    const edits = [
      { ...expectedDeck, eggDeck: [] },
      { ...expectedDeck, name: "Renamed" },
    ];
    const results = await Promise.allSettled([
      career.saveDeck({ ...request, deck: edits[0]! }),
      otherCareer.saveDeck({ ...request, deck: edits[1]! }),
    ]);
    expect(countFulfilled(results)).toBe(1);
    const saved = (await career.getState(accountId)).profile!.collection.decks[0]!;
    expect(saved).toMatchObject(edits[results.findIndex((result) => result.status === "fulfilled")]!);
  });

  it("keeps the two server-assigned deck IDs distinct during concurrent imports", async () => {
    const deck = { mainDeck: ["ST1-03"], eggDeck: [] };
    const [first, second] = await Promise.all([
      career.saveDeck({ accountId, deck: { ...deck, name: "First" } }),
      otherCareer.saveDeck({ accountId, deck: { ...deck, name: "Second" } }),
    ]);
    expect(first).not.toBe(second);
    await career.saveDeck({
      accountId,
      id: first,
      expectedDeck: { ...deck, name: "First" },
      deck: { ...deck, name: "Edited" },
    });
    const { profile } = await career.getState(accountId);
    expect(profile!.collection.decks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: first, name: "Edited" }),
        expect.objectContaining({ id: second, name: "Second" }),
      ]),
    );
  });

  it("refuses the second review of the same extra on two devices", async () => {
    await completeCareerJourney({ accounts, accountId });
    const owner = { db: accounts.pool, accountId };
    const collection = await careerRecords.readCollection(owner);
    collection.cards["BT1-009"] = 5;
    await careerRecords.saveCollection({ ...owner, collection });
    const order = { accountId, cards: { "BT1-009": 1 }, expectedOwned: { "BT1-009": 5 } };
    const results = await Promise.allSettled([career.dismantleCards(order), otherCareer.dismantleCards(order)]);
    expect(countFulfilled(results)).toBe(1);
    const { profile } = await career.getState(accountId);
    expect(profile!.collection.cards["BT1-009"]).toBe(4);
    expect(profile!.data).toBe(20);
  });

  it("pays a victory once when two servers report the same match", async () => {
    const battle = {
      accountId,
      matchId: randomUUID(),
      foeId: "agumon",
      won: true,
      mainDeck: getCareerFoeDeck({ foeId: "agumon" }).mainDeck,
      turnCount: 9,
      securityCount: 0,
    };
    await Promise.all([
      new CareerBattleStore(accounts, clock).recordBattle(battle),
      new CareerBattleStore(otherAccounts, clock).recordBattle(battle),
    ]);
    expect((await career.getState(accountId)).profile).toMatchObject({ bits: 200, victories: ["agumon"] });
  });

  it("pays one completed Journey reward plus one daily mission across simultaneous reports", async () => {
    await completeCareerJourney({ accounts, accountId });
    const battle = {
      accountId,
      matchId: randomUUID(),
      foeId: "agumon",
      won: true,
      mainDeck: getCareerFoeDeck({ foeId: "agumon" }).mainDeck,
      turnCount: 9,
      securityCount: 0,
    };
    await Promise.all([
      new CareerBattleStore(accounts, clock).recordBattle(battle),
      new CareerBattleStore(otherAccounts, clock).recordBattle(battle),
    ]);
    expect((await career.getState(accountId)).profile).toMatchObject({
      bits: 450,
      data: 100,
      lastReward: { firstWin: false, bits: 450, missionBits: 200, data: 100, packs: {} },
    });
  });

  it("pays three of four friend matches of one pair that end together", async () => {
    const rivalId = (await accounts.accountForIdentity("discord", randomUUID(), "Rival")).id;
    await career.start({ accountId: rivalId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId });
    const record = (store: AccountStore, accountIds: [string, string]) =>
      new CareerFriendStore(store, clock).recordMatch({
        matchId: randomUUID(),
        accountIds,
        winnerAccountId: accountId,
        turnCount: careerEconomy.lossMinimumTurns,
        winnerSecurityCount: 0,
      });
    await Promise.all([
      record(accounts, [accountId, rivalId]),
      record(otherAccounts, [rivalId, accountId]),
      record(accounts, [rivalId, accountId]),
      record(otherAccounts, [accountId, rivalId]),
    ]);
    const missionBits = careerEconomy.easyMissionBits + careerEconomy.hardMissionBits;
    expect((await career.getState(accountId)).profile!.bits).toBe(careerEconomy.friendWinBits * 3 + missionBits);
    expect((await career.getState(rivalId)).profile!.bits).toBe(careerEconomy.friendLossBits * 3);
  });
});
