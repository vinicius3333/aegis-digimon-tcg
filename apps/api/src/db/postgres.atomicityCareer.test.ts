import { careerRecords } from "#api/career/careerRecords";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { randomUUID } from "node:crypto";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerBattleStore } from "#api/career/CareerBattleStore";
import { CareerStore } from "#api/career/CareerStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";

const enabled = process.env.POSTGRES_TESTS === "1";
const connection = process.env.POSTGRES_TEST_URL;
const schema = `career_${randomUUID().replaceAll("-", "")}`;
const clock = { now: () => careerLeagueCalendar.startsAt + 60_000 };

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

  it("reads a boss reward, balance and card choice from the same snapshot during a win", async () => {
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
    const order = { accountId, scope: CareerScope.JOURNEY.value, productId: "BT5", amount: 1 };
    const before = (await career.getState(accountId)).profile!.collection;
    const results = await Promise.allSettled([career.openPacks(order), otherCareer.openPacks(order)]);
    const after = (await career.getState(accountId)).profile!.collection;
    const countCards = (cards: Record<string, number>) => Object.values(cards).reduce((sum, count) => sum + count, 0);
    expect(countFulfilled(results)).toBe(1);
    expect(after.packs.BT5).toBeUndefined();
    expect(countCards(after.cards) - countCards(before.cards)).toBe(12);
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
    const request = { accountId, scope: CareerScope.JOURNEY.value, id, expectedDeck };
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
    const scope = CareerScope.JOURNEY.value;
    const deck = { mainDeck: ["ST1-03"], eggDeck: [] };
    const [first, second] = await Promise.all([
      career.saveDeck({ accountId, scope, deck: { ...deck, name: "First" } }),
      otherCareer.saveDeck({ accountId, scope, deck: { ...deck, name: "Second" } }),
    ]);
    expect(first).not.toBe(second);
    await career.saveDeck({
      accountId,
      scope,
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
    const owner = { db: accounts.pool, accountId, scope: CareerScope.JOURNEY.value };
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

  it("pays one completed Journey reward plus one daily bonus across simultaneous reports", async () => {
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
      bits: 2600,
      data: 12000,
      lastReward: { firstWin: false, bits: 2600, missionBits: 100, data: 12000, packs: {} },
    });
  });

  it("joins a season and claims its last booster once", async () => {
    await completeCareerJourney({ accounts, accountId });
    const season = career.league.getSeason();
    const join = { accountId, season, starter: CareerStarter.GABUMON.value };
    expect(countFulfilled(await Promise.allSettled([career.league.join(join), otherCareer.league.join(join)]))).toBe(1);
    await career.league.claimPacks({ accountId, season, productId: "BT5", amount: 10 });
    await career.league.claimPacks({ accountId, season, productId: "BT5", amount: 1 });
    const claim = { accountId, season, productId: "BT4", amount: 1 };
    const results = await Promise.allSettled([career.league.claimPacks(claim), otherCareer.league.claimPacks(claim)]);
    expect(countFulfilled(results)).toBe(1);
    const { league } = await career.getState(accountId);
    expect(league.standings).toMatchObject([{ isSelf: true, place: 1 }]);
    expect(league.entry).toMatchObject({
      packsLeft: 0,
      collection: { packs: { BT5: 11, BT4: 1 } },
    });
  });

  it("pays three of four simultaneous Ranked results while both players claim boosters", async () => {
    const season = career.league.getSeason();
    const rivalId = (await accounts.accountForIdentity("discord", randomUUID(), "Rival")).id;
    await career.start({ accountId: rivalId, starter: CareerStarter.AGUMON.value });
    for (const player of [accountId, rivalId]) {
      await completeCareerJourney({ accounts, accountId: player });
      await career.league.join({ accountId: player, season, starter: CareerStarter.GABUMON.value });
    }
    const countPacks = (packs: Record<string, number>) => Object.values(packs).reduce((sum, count) => sum + count, 0);
    const before = countPacks((await career.getState(accountId)).profile!.collection.packs);
    const record = (store: CareerStore, accountIds: [string, string]) =>
      store.league.recordMatch({
        matchId: randomUUID(),
        season,
        format: CareerLeagueBand.STANDARD.value,
        accountIds,
        winnerAccountId: accountId,
        turnCount: careerEconomy.lossMinimumTurns,
      });
    const claim = (store: CareerStore, player: string) =>
      store.league.claimPacks({ accountId: player, season, productId: "BT5", amount: 1 });
    await Promise.all([
      record(career, [accountId, rivalId]),
      claim(otherCareer, accountId),
      record(otherCareer, [rivalId, accountId]),
      claim(career, rivalId),
      record(career, [rivalId, accountId]),
      claim(otherCareer, accountId),
      record(otherCareer, [accountId, rivalId]),
      claim(career, rivalId),
    ]);
    const winner = await career.getState(accountId);
    const loser = await career.getState(rivalId);
    expect(winner.profile!.bits).toBe(careerEconomy.leagueWinBits * 3);
    expect(loser.profile!.bits).toBe(careerEconomy.leagueLossBits * 3);
    expect(countPacks(winner.profile!.collection.packs)).toBe(before + 3);
    expect(winner.league.entry).toMatchObject({ wins: 4, collection: { packs: { BT5: 2 } } });
    expect(loser.league.entry).toMatchObject({ losses: 4, collection: { packs: { BT5: 2 } } });
  });
});
