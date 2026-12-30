import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import type { CareerTradeResult } from "@aegis/shared/career/trades/CareerTradeContracts";
import { addCareerCards } from "#api/career/trades/addCareerCards.fixture";
import { careerRecords } from "#api/career/careerRecords";
import type { CareerDeckSaveResult } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { installCareerRoutes } from "#api/career/installCareerRoutes";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

let accounts: AccountStore;
let store: CareerStore;
let clock: number;
let accountId: string;
let baseUrl: string;
let cookie: string;
let closeServer: () => Promise<void>;

beforeEach(async () => {
  accounts = new AccountStore(createMemoryPool());
  const account = await accounts.accountForIdentity("discord", "tamer", "Tamer");
  const session = await accounts.issueSession(account);
  cookie = `aegis_session=${session.id}`;
  accountId = account.id;
  clock = careerLeagueCalendar.startsAt + 1000;
  store = new CareerStore(accounts, { now: () => clock });
  const app = express();
  app.use(express.json());
  installCareerRoutes({
    app,
    store,
    session: async (req) => (req.headers.cookie === cookie ? session : undefined),
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  closeServer = () => new Promise<void>((resolve) => server.close(() => resolve()));
});

afterEach(async () => {
  await closeServer();
  await accounts.close();
});

const loadDeck = (foeId: string, headers: Record<string, string>) =>
  fetch(`${baseUrl}/career/foes/${foeId}/deck`, { headers });

describe("the deck of a rival", () => {
  it.each(["agumon", "etemon"])("lists every card of %s", async (foeId) => {
    const response = await loadDeck(foeId, { cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(getCareerFoeDeck({ foeId }));
  });

  it("refuses an unknown rival", async () => {
    const response = await loadDeck("nobody", { cookie });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });

  it("needs an account", async () => {
    expect((await loadDeck("agumon", {})).status).toBe(401);
  });
});

it("returns the saved deck ID alongside the refreshed collection", async () => {
  await store.start({ accountId, starter: CareerStarter.AGUMON.value });
  const deck = { scope: CareerScope.JOURNEY.value, name: "Another draft", mainDeck: ["ST1-03"], eggDeck: [] };
  const response = await fetch(`${baseUrl}/career/decks`, {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify(deck),
  });
  expect(response.status).toBe(200);
  const result = (await response.json()) as CareerDeckSaveResult;
  expect(result.savedDeckId).toBeTruthy();
  expect(result.profile!.collection.decks.find(({ id }) => id === result.savedDeckId)).toMatchObject({
    name: deck.name,
  });
});

describe("creating many cards at once", () => {
  it.each([undefined, {}, { "BT1-010": 0 }, { "BT1-009": 0, "BT1-010": 0 }])(
    "rejects an absent or mismatched snapshot %j without charging",
    async (expectedOwned) => {
      await store.start({ accountId, starter: CareerStarter.AGUMON.value });
      await completeCareerJourney({ accounts, accountId });
      await accounts.pool.query("UPDATE career_profiles SET data=1000 WHERE account_id=$1", [accountId]);
      const before = await store.getState(accountId);
      const response = await fetch(`${baseUrl}/career/cards/craft-all`, {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ cards: { "BT1-009": 1 }, expectedOwned }),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "invalid" });
      expect(await store.getState(accountId)).toEqual(before);
    },
  );

  const create = (headers: Record<string, string>) =>
    fetch(`${baseUrl}/career/cards/craft-all`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ cards: { "BT1-009": 1 }, expectedOwned: { "BT1-009": 0 } }),
    });

  it("needs an account, and an open Lab", async () => {
    expect((await create({})).status).toBe(401);
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    const response = await create({ cookie });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "locked" });
  });
});

it("requires the reviewed counts before dismantling and rejects a second confirmation", async () => {
  await store.start({ accountId, starter: CareerStarter.AGUMON.value });
  await completeCareerJourney({ accounts, accountId });
  const { id, name, mainDeck, eggDeck } = (await store.getState(accountId)).profile!.collection.decks[0]!;
  await store.deleteDeck({
    accountId,
    id,
    expectedDeck: { name, mainDeck, eggDeck },
    scope: CareerScope.JOURNEY.value,
  });
  function dismantle(expectedOwned?: Record<string, number>) {
    return fetch(`${baseUrl}/career/cards/dismantle`, {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ cards: { "ST1-02": 1 }, expectedOwned }),
    });
  }
  expect((await dismantle()).status).toBe(409);
  const expectedOwned = { "ST1-02": 4 };
  expect((await dismantle(expectedOwned)).status).toBe(200);
  const stale = await dismantle(expectedOwned);
  expect(stale.status).toBe(409);
  expect(await stale.json()).toEqual({ error: "collection-changed" });
  expect((await store.getState(accountId)).profile!.collection.cards["ST1-02"]).toBe(3);
});

describe("confirming changes against the collection the player saw", () => {
  const scope = CareerScope.JOURNEY.value;
  const craft = { cards: { "BT1-009": 1 }, expectedOwned: { "BT1-009": 0 } };

  function submit(path: string, body: unknown, method = "POST") {
    return fetch(baseUrl + "/career/" + path, {
      method,
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  beforeEach(async () => {
    await store.start({ accountId, starter: CareerStarter.AGUMON.value });
    await completeCareerJourney({ accounts, accountId });
    await accounts.pool.query("UPDATE career_profiles SET data=1000 WHERE account_id=$1", [accountId]);
  });

  it("does not spend Data before returning a seasonal deck to the last Journey slot", async () => {
    const { profile, league } = await store.getState(accountId);
    const collection = profile!.collection;
    const first = collection.decks[0]!;
    collection.decks = Array.from({ length: careerDeckLimits.decksPerCollection - 1 }, (_, i) => ({
      ...first,
      id: String(i),
    }));
    await careerRecords.saveCollection({ db: accounts.pool, accountId, scope, collection });
    expect((await submit("league/join", { season: league.season, starter: CareerStarter.GABUMON.value })).status).toBe(
      200,
    );
    clock += careerLeagueCalendar.weeks * careerLeagueCalendar.weekMs;
    expect((await submit("cards/craft-all", { ...craft, requiresDeckSlot: true })).status).toBe(409);
    const after = (await store.getState(accountId)).profile!;
    expect(after.data).toBe(profile!.data);
    expect(after.collection.decks).toHaveLength(careerDeckLimits.decksPerCollection);
    expect(after.collection.cards["BT1-009"]).toBeUndefined();
  });

  it("does not use a new season's quota or sealed boosters from an old tab", async () => {
    const season = store.league.getSeason();
    const starter = CareerStarter.AGUMON.value;
    const order = { season, productId: "BT5", amount: 1 };
    expect((await submit("league/join", { season, starter })).status).toBe(200);
    clock += careerLeagueCalendar.weeks * careerLeagueCalendar.weekMs;
    const current = (await store.getState(accountId)).league.season;
    expect((await submit("league/join", { season, starter })).status).toBe(409);
    expect((await submit("league/join", { season: current, starter })).status).toBe(200);
    expect((await submit("league/packs", { ...order, season: current })).status).toBe(200);
    const before = await store.getState(accountId);
    expect((await submit("league/packs", order)).status).toBe(409);
    expect((await submit("packs/open", { ...order, scope: CareerScope.LEAGUE.value })).status).toBe(409);
    expect(await store.getState(accountId)).toEqual(before);
  });

  it("rejects a stale edit, deletion or Ranked preview without losing a newer edit", async () => {
    const { profile, league } = await store.getState(accountId);
    const { id, name, mainDeck, eggDeck } = profile!.collection.decks[0]!;
    const expectedDeck = { name, mainDeck, eggDeck };
    const edit = { ...expectedDeck, id, scope, expectedDeck };
    expect((await submit("decks", { ...edit, eggDeck: [] })).status).toBe(200);
    expect((await submit("decks", { ...edit, name: "Renamed" })).status).toBe(409);
    expect((await submit("decks/" + scope + "/" + id, { expectedDeck }, "DELETE")).status).toBe(409);
    expect((await submit("league/join", { season: league.season, deckId: id, expectedDeck })).status).toBe(409);
    const after = await store.getState(accountId);
    expect(after.profile!.collection.decks[0]).toMatchObject({ id, name, eggDeck: [] });
    expect(after.league.entry).toBeNull();
  });

  it("rejects a changed account deck when confirming the Ranked preview", async () => {
    const { profile, league } = await store.getState(accountId);
    const { name, mainDeck, eggDeck } = profile!.collection.decks[0]!;
    const expectedDeck = { name, mainDeck, eggDeck };
    const { id } = await accounts.saveDeck(accountId, { ...expectedDeck, eggDeck: [] });
    const order = { season: league.season, accountDeckId: id, expectedDeck };
    expect((await submit("league/join", order)).status).toBe(409);
    expect((await submit("league/join", { ...order, expectedDeck: { ...expectedDeck, eggDeck: [] } })).status).toBe(
      200,
    );
  });

  it("rejects a malformed slot flag and a stale single-card confirmation without a second charge", async () => {
    for (const requiresDeckSlot of ["true", null, 1]) {
      expect((await submit("cards/craft-all", { ...craft, requiresDeckSlot })).status).toBe(400);
    }
    const card = { cardId: "BT1-009" };
    expect((await submit("cards/craft", card)).status).toBe(400);
    expect((await submit("cards/craft", { ...card, expectedOwned: 0 })).status).toBe(200);
    const before = await store.getState(accountId);
    expect((await submit("cards/craft", { ...card, expectedOwned: 0 })).status).toBe(409);
    expect(await store.getState(accountId)).toEqual(before);
  });
});

describe("challenges and trades over HTTP", () => {
  function send(path: string, body?: unknown, headers: Record<string, string> = { cookie }) {
    return fetch(`${baseUrl}/career/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  let friendId: string;

  beforeEach(async () => {
    friendId = (await accounts.accountForIdentity("discord", "friend", "Friend")).id;
    for (const id of [accountId, friendId]) {
      await store.start({ accountId: id, starter: CareerStarter.AGUMON.value });
    }
    await accounts.pool.query("INSERT INTO friendships (account_id,friend_id,created_at) VALUES ($1,$2,1),($2,$1,1)", [
      accountId,
      friendId,
    ]);
    await addCareerCards({ accounts, accountId, printings: { "BT1-009": 1 } });
    await addCareerCards({ accounts, accountId: friendId, printings: { "BT1-011": 1 } });
  });

  it("needs an account", async () => {
    expect((await send("trades", undefined, {})).status).toBe(401);
    expect((await send("trades", {}, {})).status).toBe(401);
    expect((await send("challenges/claim", {}, {})).status).toBe(401);
  });

  it("refuses a challenge that is not reached", async () => {
    const response = await send("challenges/claim", { challenge: "stars", tier: 0 });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "locked" });
  });

  it("lists the options, offers, accepts and returns the new state", async () => {
    const options = await send(`trades/friends/${friendId}`);
    expect(await options.json()).toEqual({ gives: { "BT1-009": 1 }, receives: { "BT1-011": 1 } });
    const offered = await send("trades", { friendId, givesId: "BT1-009", receivesId: "BT1-011" });
    expect(offered.status).toBe(200);
    const { state, trades } = (await offered.json()) as CareerTradeResult;
    expect(state.profile!.collection.cards["BT1-009"]).toBe(1);
    expect(trades.trades).toHaveLength(1);
    const cancelled = await send(`trades/${trades.trades[0]!.id}/cancel`, {});
    expect(((await cancelled.json()) as CareerTradeResult).trades.trades).toEqual([]);
    await store.trades.offer({ accountId: friendId, friendId: accountId, givesId: "BT1-011", receivesId: "BT1-009" });
    const incoming = (await (await send("trades")).json()) as CareerTradeResult["trades"];
    const accepted = await send(`trades/${incoming.trades[0]!.id}/accept`, {});
    expect(accepted.status).toBe(200);
    const after = (await accepted.json()) as CareerTradeResult;
    expect(after.state.profile!.collection.cards["BT1-009"]).toBeUndefined();
    expect(after.state.profile!.collection.cards["BT1-011"]).toBe(1);
    expect(after.trades.tradesLeft).toBe(incoming.tradesLeft - 1);
  });

  it("treats a malformed trade ID as a closed trade and a malformed friend ID as a stranger", async () => {
    for (const action of ["accept", "decline", "cancel"]) {
      const response = await send(`trades/nope/${action}`, {});
      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ error: "trade-closed" });
    }
    const response = await send("trades/friends/nope");
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "not-friends" });
  });
});
