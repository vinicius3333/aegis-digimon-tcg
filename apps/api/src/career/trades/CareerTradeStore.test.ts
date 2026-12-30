import { randomUUID } from "node:crypto";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { addCareerCards } from "#api/career/trades/addCareerCards.fixture";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

const dayMs = 24 * 60 * 60 * 1000;
const card = "BT1-009";
const wanted = "BT1-011";

let accounts: AccountStore;
let store: CareerStore;
let clock: number;
let senderId: string;
let recipientId: string;

async function createAccount(name: string) {
  return (await accounts.accountForIdentity("discord", randomUUID(), name)).id;
}

async function befriend(firstId: string, secondId: string) {
  await accounts.pool.query("INSERT INTO friendships (account_id,friend_id,created_at) VALUES ($1,$2,1),($2,$1,1)", [
    firstId,
    secondId,
  ]);
}

function addCards(accountId: string, printings: CareerCounts) {
  return addCareerCards({ accounts, accountId, printings });
}

function offer(givesId = card, receivesId = wanted) {
  return store.trades.offer({ accountId: senderId, friendId: recipientId, givesId, receivesId });
}

async function offerTrade(givesId?: string, receivesId?: string) {
  await offer(givesId, receivesId);
  return (await store.trades.getTrades(recipientId)).trades[0]!.id;
}

function accept(tradeId: string, accountId = recipientId) {
  return store.trades.accept({ accountId, tradeId });
}

async function readCollection(accountId: string) {
  return (await store.getState(accountId)).profile!.collection;
}

async function countOwned(accountId: string, cardId: string) {
  return (await readCollection(accountId)).cards[cardId] ?? 0;
}

async function readNotifications(accountId: string) {
  const { rows } = await accounts.pool.query("SELECT kind, payload FROM notifications WHERE account_id=$1", [
    accountId,
  ]);
  return rows;
}

beforeEach(async () => {
  clock = careerLeagueCalendar.startsAt + 60_000;
  accounts = new AccountStore(createMemoryPool());
  store = new CareerStore(accounts, { now: () => (clock += 1), random: () => 0 });
  senderId = await createAccount("Sender");
  recipientId = await createAccount("Recipient");
  await store.start({ accountId: senderId, starter: CareerStarter.AGUMON.value });
  await store.start({ accountId: recipientId, starter: CareerStarter.GABUMON.value });
  await befriend(senderId, recipientId);
  await addCards(senderId, { [card]: 1 });
  await addCards(recipientId, { [wanted]: 1 });
});

afterEach(() => accounts.close());

describe("offering a trade", () => {
  it("shows the same offer from each side and tells the recipient", async () => {
    await offer();
    const sent = await store.trades.getTrades(senderId);
    const received = await store.trades.getTrades(recipientId);
    expect(sent.trades).toMatchObject([
      { friend: { accountId: recipientId }, isIncoming: false, givesId: card, receivesId: wanted },
    ]);
    expect(received.trades).toMatchObject([
      { id: sent.trades[0]!.id, friend: { accountId: senderId }, isIncoming: true, givesId: wanted, receivesId: card },
    ]);
    const { createdAt, expiresAt } = sent.trades[0]!;
    expect(expiresAt - createdAt).toBe(careerEconomy.tradeDays * dayMs);
    expect(sent.tradesLeft).toBe(careerEconomy.tradesPerDay);
    expect(await readNotifications(recipientId)).toEqual([
      { kind: "career_trade_offered", payload: { accountId: senderId, displayName: "Sender" } },
    ]);
    expect(await readNotifications(senderId)).toEqual([]);
  });

  it("keeps one offer and one notification when the same offer is confirmed twice", async () => {
    await offer();
    await offer();
    expect((await store.trades.getTrades(senderId)).trades).toHaveLength(1);
    expect(await readNotifications(recipientId)).toHaveLength(1);
  });

  it("refuses cards of different value, the same printing and unknown cards", async () => {
    await addCards(senderId, { "BT1-010": 1 });
    await addCards(recipientId, { [card]: 1 });
    await expect(offer("BT1-010", wanted)).rejects.toThrow("invalid");
    await expect(offer(card, card)).rejects.toThrow("invalid");
    await expect(offer("constructor", "constructor")).rejects.toThrow("invalid");
    await expect(
      store.trades.offer({ accountId: senderId, friendId: recipientId, givesId: [card], receivesId: wanted }),
    ).rejects.toThrow("invalid");
  });

  it("refuses a copy that a saved deck needs, whatever its art", async () => {
    const scope = CareerScope.JOURNEY.value;
    const deck = { name: "Keep", mainDeck: ["BT4-011"], eggDeck: [] };
    const options = { accountId: senderId, friendId: recipientId };
    await addCards(recipientId, { "BT1-012": 1 });
    await addCards(senderId, { "BT4-011_P1": 1 });
    await store.saveDeck({ accountId: senderId, scope, deck });
    expect((await store.trades.getOptions(options)).gives).toEqual({ [card]: 1 });
    await addCards(senderId, { "BT4-011": 1 });
    expect((await store.trades.getOptions(options)).gives).toEqual({ [card]: 1, "BT4-011": 1, "BT4-011_P1": 1 });
    await store.saveDeck({ accountId: senderId, scope, deck: { ...deck, mainDeck: ["BT4-011", "BT4-011"] } });
    expect((await store.trades.getOptions(options)).gives).toEqual({ [card]: 1 });
    await expect(offer("BT4-011", "BT1-012")).rejects.toThrow("collection-changed");
  });

  it("refuses a card from a set the receiver has not opened, in both directions", async () => {
    await addCards(senderId, { "ST1-02": 1 });
    await addCards(recipientId, { "ST2-02": 1 });
    await expect(offer("ST1-02", wanted)).rejects.toThrow("locked");
    await expect(offer(card, "ST2-02")).rejects.toThrow("locked");
    const { gives, receives } = await store.trades.getOptions({ accountId: senderId, friendId: recipientId });
    expect(gives).toEqual({ [card]: 1 });
    expect(receives).toEqual({ [wanted]: 1 });
  });

  it("only deals with friends who started Career and are not blocked", async () => {
    const strangerId = await createAccount("Stranger");
    const newcomerId = await createAccount("Another friend");
    await befriend(senderId, newcomerId);
    const order = { accountId: senderId, givesId: card, receivesId: wanted };
    for (const friendId of [strangerId, senderId, randomUUID(), "nobody", undefined]) {
      await expect(store.trades.offer({ ...order, friendId })).rejects.toThrow("not-friends");
      await expect(store.trades.getOptions({ accountId: senderId, friendId })).rejects.toThrow("not-friends");
    }
    await expect(store.trades.offer({ ...order, friendId: newcomerId })).rejects.toThrow("not-started");
    expect((await store.trades.getTrades(senderId)).friends).toMatchObject([
      { accountId: newcomerId, hasCareer: false },
      { accountId: recipientId, hasCareer: true },
    ]);
    const tradeId = await offerTrade();
    await accounts.pool.query("INSERT INTO account_blocks (blocker_id,blocked_id,created_at) VALUES ($1,$2,1)", [
      recipientId,
      senderId,
    ]);
    await expect(offer()).rejects.toThrow("not-friends");
    await expect(accept(tradeId)).rejects.toThrow("not-friends");
    expect(await store.trades.getTrades(senderId)).toMatchObject({
      friends: [{ accountId: newcomerId }],
      trades: [],
    });
  });

  it("stops at the limit of open offers and frees a place when one is cancelled", async () => {
    for (let count = 0; count < careerEconomy.openTradesPerPlayer; count++) {
      await accounts.pool.query(
        `INSERT INTO career_trades (id,sender_id,recipient_id,sender_card,recipient_card,status,created_at)
         VALUES ($1,$2,$3,'BT1-012',$4,'open',$5)`,
        [randomUUID(), senderId, recipientId, wanted, clock],
      );
    }
    await expect(offer()).rejects.toThrow("trade-limit");
    const { trades } = await store.trades.getTrades(senderId);
    expect(trades).toHaveLength(careerEconomy.openTradesPerPlayer);
    await store.trades.cancel({ accountId: senderId, tradeId: trades[0]!.id });
    await offer();
  });
});

describe("answering a trade", () => {
  it("moves one copy each way and tells the sender", async () => {
    const tradeId = await offerTrade();
    await accept(tradeId);
    expect(await countOwned(senderId, card)).toBe(0);
    expect(await countOwned(senderId, wanted)).toBe(1);
    expect(await countOwned(recipientId, card)).toBe(1);
    expect(await countOwned(recipientId, wanted)).toBe(0);
    expect(await readNotifications(senderId)).toEqual([
      { kind: "career_trade_accepted", payload: { accountId: recipientId, displayName: "Recipient" } },
    ]);
    for (const accountId of [senderId, recipientId]) {
      expect(await store.trades.getTrades(accountId)).toMatchObject({
        trades: [],
        tradesLeft: careerEconomy.tradesPerDay - 1,
      });
    }
    await expect(accept(tradeId)).rejects.toThrow("trade-closed");
    expect(await countOwned(recipientId, card)).toBe(1);
  });

  it("moves the exact art and leaves the regular copies alone", async () => {
    await addCards(senderId, { "BT4-011_P1": 1, "BT4-011": 1 });
    await addCards(recipientId, { "BT1-015_P1": 1 });
    await accept(await offerTrade("BT4-011_P1", "BT1-015_P1"));
    const sender = await readCollection(senderId);
    const recipient = await readCollection(recipientId);
    expect(sender.cards).toMatchObject({ "BT4-011": 1, "BT1-015": 1 });
    expect(sender.alternateArts).toEqual({ "BT1-015_P1": 1 });
    expect(recipient.cards["BT4-011"]).toBe(1);
    expect(recipient.cards["BT1-015"]).toBeUndefined();
    expect(recipient.alternateArts).toEqual({ "BT4-011_P1": 1 });
  });

  it("moves nothing when the sender no longer has the card, and keeps the offer open", async () => {
    const tradeId = await offerTrade();
    await addCards(senderId, { [card]: -1 });
    await expect(accept(tradeId)).rejects.toThrow("collection-changed");
    expect(await countOwned(recipientId, wanted)).toBe(1);
    expect((await store.trades.getTrades(recipientId)).trades).toMatchObject([{ id: tradeId }]);
  });

  it("accepts and closes only for the right player", async () => {
    const tradeId = await offerTrade();
    const strangerId = await createAccount("Stranger");
    await store.start({ accountId: strangerId, starter: CareerStarter.AGUMON.value });
    for (const accountId of [senderId, strangerId]) {
      await expect(accept(tradeId, accountId)).rejects.toThrow("trade-closed");
      await expect(store.trades.decline({ accountId, tradeId })).rejects.toThrow("trade-closed");
    }
    await expect(store.trades.cancel({ accountId: recipientId, tradeId })).rejects.toThrow("trade-closed");
    await expect(accept("not-a-trade")).rejects.toThrow("trade-closed");
    await store.trades.decline({ accountId: recipientId, tradeId });
    await expect(store.trades.decline({ accountId: recipientId, tradeId })).rejects.toThrow("trade-closed");
    await expect(store.trades.cancel({ accountId: senderId, tradeId })).rejects.toThrow("trade-closed");
    await expect(accept(tradeId)).rejects.toThrow("trade-closed");
  });

  it("forgets an offer after seven days", async () => {
    const tradeId = await offerTrade();
    clock += careerEconomy.tradeDays * dayMs;
    expect((await store.trades.getTrades(recipientId)).trades).toEqual([]);
    await expect(accept(tradeId)).rejects.toThrow("trade-closed");
    await expect(store.trades.cancel({ accountId: senderId, tradeId })).rejects.toThrow("trade-closed");
  });

  it("stops both players after five accepted trades in a day", async () => {
    await addCards(senderId, { [card]: careerEconomy.tradesPerDay });
    await addCards(recipientId, { [wanted]: careerEconomy.tradesPerDay });
    for (let count = 0; count < careerEconomy.tradesPerDay; count++) {
      await accept(await offerTrade());
    }
    await expect(offer()).rejects.toThrow("trade-limit");
    const thirdId = await createAccount("Third");
    await store.start({ accountId: thirdId, starter: CareerStarter.AGUMON.value });
    await befriend(thirdId, recipientId);
    await addCards(thirdId, { [card]: 1 });
    await store.trades.offer({ accountId: thirdId, friendId: recipientId, givesId: card, receivesId: wanted });
    const { trades, tradesLeft } = await store.trades.getTrades(recipientId);
    expect(tradesLeft).toBe(0);
    await expect(accept(trades[0]!.id)).rejects.toThrow("trade-limit");
    clock += dayMs;
    await accept(trades[0]!.id);
    expect(await countOwned(thirdId, wanted)).toBe(1);
  });

  it("returns the sender's finished season first and asks the recipient to reload theirs", async () => {
    const season = store.league.getSeason();
    for (const accountId of [senderId, recipientId]) {
      await completeCareerJourney({ accounts, accountId });
      await store.league.join({ accountId, season, starter: CareerStarter.AGUMON.value });
    }
    clock = careerLeagueCalendar.startsAt + careerLeagueCalendar.weeks * careerLeagueCalendar.weekMs + 1;
    const tradeId = await offerTrade();
    await expect(accept(tradeId)).rejects.toThrow("collection-changed");
    expect((await store.getState(recipientId)).profile!.mergedSeason).toBe(season);
    await accept(tradeId);
    expect(await countOwned(senderId, "ST1-02")).toBe(8);
    expect(await countOwned(senderId, wanted)).toBe(1);
  });
});
