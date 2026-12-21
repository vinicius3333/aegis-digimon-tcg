import type { AddressInfo } from "node:net";
import express from "express";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { AccountStore, type StoredMatchRecord } from "#api/accounts/AccountStore";
import { installAccountRoutes } from "#api/accounts/routes";

let url: string;
let store: AccountStore;
let close: () => Promise<void>;

beforeEach(async () => {
  store = new AccountStore(createMemoryPool());
  const app = express();
  app.use(express.json());
  installAccountRoutes(app, store);
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => new Promise<void>((resolve) => server.close(() => resolve()));
});

afterEach(async () => {
  await close();
  await store.close();
});

type RecordMatchParams = { accountId: string; roomId: string; deckId: string } & Partial<StoredMatchRecord>;

async function recordMatch({ accountId, roomId, deckId, ...changes }: RecordMatchParams) {
  await store.recordRecentMatch(accountId, roomId, {
    id: roomId,
    mode: "casual",
    opponentKind: "human",
    opponentName: "Rival",
    result: "win",
    reason: "security",
    finishedAt: 1000,
    ownDeckId: deckId,
    ownDeckName: deckId,
    ownDeckStartedAt: 1000,
    ...changes,
  });
}

async function signIn(subject: string) {
  const account = await store.accountForIdentity("discord", subject, subject);
  return { account, cookie: `aegis_session=${(await store.issueSession(account)).id}` };
}

describe("GET /account/decks/performance", () => {
  it("refuses a visitor without a session", async () => {
    expect((await fetch(`${url}/account/decks/performance`)).status).toBe(401);
  });

  it("totals human games for each of the player's saved decks only", async () => {
    const owner = await signIn("owner");
    const other = await signIn("other");
    await store.saveDeck(owner.account.id, { id: "blue", name: "Blue", mainDeck: ["BT1-010"], eggDeck: [] });
    await store.saveDeck(owner.account.id, { id: "idle", name: "Idle", mainDeck: ["BT1-010"], eggDeck: [] });
    await store.saveDeck(other.account.id, { id: "blue", name: "Other Blue", mainDeck: ["BT1-010"], eggDeck: [] });
    await recordMatch({ accountId: owner.account.id, roomId: "win", deckId: "blue" });
    await recordMatch({ accountId: owner.account.id, roomId: "loss", deckId: "blue", result: "loss" });
    await recordMatch({ accountId: owner.account.id, roomId: "bot", deckId: "blue", opponentKind: "bot", mode: "bot" });
    await recordMatch({ accountId: owner.account.id, roomId: "deleted", deckId: "gone" });
    await recordMatch({ accountId: other.account.id, roomId: "other", deckId: "blue", result: "loss" });

    const response = await fetch(`${url}/account/decks/performance`, { headers: { Cookie: owner.cookie } });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual([
      { deckId: "blue", name: "Blue", stats: { matches: 2, wins: 1, losses: 1, draws: 0 } },
    ]);
  });

  it("counts winning attacks by deck and player, breaking ties by the latest finish", async () => {
    const owner = await signIn("owner");
    const other = await signIn("other");
    const accountId = owner.account.id;
    const deck = { id: "red", name: "Red", mainDeck: ["BT1-009", "BT1-015"], eggDeck: [] };
    await store.saveDeck(accountId, deck);
    await store.saveDeck(accountId, { ...deck, id: "second" });
    const first = { accountId, deckId: deck.id, winningAttackCardId: "BT1-009" };
    const second = { ...first, winningAttackCardId: "BT1-015" };
    await recordMatch({ ...first, roomId: "early" });
    await recordMatch({ ...first, roomId: "early" });
    await recordMatch({ ...second, roomId: "late", finishedAt: 2000 });
    await recordMatch({ ...first, roomId: "loss", result: "loss" });
    await recordMatch({ ...first, roomId: "bot", opponentKind: "bot", mode: "bot" });
    await recordMatch({ ...first, roomId: "other", accountId: other.account.id });
    await recordMatch({ ...first, roomId: "different", deckId: "second" });
    const headers = { Cookie: owner.cookie };
    const response = await fetch(`${url}/account/decks/performance`, { headers });
    expect(await response.json()).toEqual([
      {
        deckId: "red",
        name: "Red",
        stats: { matches: 3, wins: 2, losses: 1, draws: 0 },
        mvp: { cardId: "BT1-015", winningAttacks: 1 },
      },
      {
        deckId: "second",
        name: "Red",
        stats: { matches: 1, wins: 1, losses: 0, draws: 0 },
        mvp: { cardId: "BT1-009", winningAttacks: 1 },
      },
    ]);
    await recordMatch({ ...first, roomId: "another" });
    expect((await store.savedDeckPerformance(accountId))[0]?.mvp).toEqual({ cardId: "BT1-009", winningAttacks: 2 });
    const history = await store.matchHistory(accountId, { page: 1, limit: 25 });
    for (const match of history.matches) {
      expect(match).not.toHaveProperty("winningAttackCardId");
    }
  });
});
