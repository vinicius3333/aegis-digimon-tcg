import type { AddressInfo } from "node:net";
import { ALL_FAMOUS_DECKS, isFamousDeckAvailable } from "@aegis/shared";
import type { CommunityDeckComment } from "@aegis/shared/decks/CommunityDeckComment";
import express from "express";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { installAccountRoutes } from "#api/accounts/routes";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { BlockStore } from "#api/blocks/BlockStore";
import { NotificationStore } from "#api/notifications/NotificationStore";

type Player = { id: string; cookie: string };

const legalDeck = ALL_FAMOUS_DECKS.filter(isFamousDeckAvailable)
  .map((deck) => deck.decklist)
  .find((list) => list.mainDeck.length === 50 && list.eggDeck.length <= 5)!;

let store: AccountStore;
let url: string;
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

async function signIn(name: string, { admin = false } = {}): Promise<Player> {
  const account = await store.accountForIdentity("discord", name, name);
  if (admin) await store.pool.query("UPDATE accounts SET roles=ARRAY['admin'] WHERE id=$1", [account.id]);
  const session = await store.issueSession(account);
  return { id: account.id, cookie: `aegis_session=${session.id}` };
}

async function call(path: string, method = "GET", player?: Player, body?: unknown): Promise<Response> {
  return fetch(`${url}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(player ? { Cookie: player.cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function publish(author: Player): Promise<string> {
  await store.saveDeck(author.id, {
    id: "deck-1",
    name: "Commented deck",
    mainDeck: [...legalDeck.mainDeck],
    eggDeck: [...legalDeck.eggDeck],
  });
  const response = await call("/community/publications/deck-1", "PUT", author);
  return ((await response.json()) as { id: string }).id;
}

async function comment(deckId: string, player: Player, body: string) {
  return call(`/community/decks/${deckId}/comments`, "POST", player, { body });
}

describe("community deck comments", () => {
  it("lets signed-in players comment and everyone read the thread", async () => {
    const author = await signIn("Author");
    const reader = await signIn("Reader");
    const deckId = await publish(author);

    expect((await call(`/community/decks/${deckId}/comments`, "POST", undefined, { body: "Hi" })).status).toBe(401);
    expect((await comment(deckId, reader, "  Great curve!  ")).status).toBe(201);

    const thread = (await (await call(`/community/decks/${deckId}/comments`)).json()) as CommunityDeckComment[];
    expect(thread).toMatchObject([{ body: "Great curve!", author: { displayName: "Reader" }, canDelete: false }]);
  });

  it("refuses empty, oversized and blocked comments", async () => {
    const author = await signIn("Author");
    const reader = await signIn("Reader");
    const deckId = await publish(author);

    expect((await comment(deckId, reader, "   ")).status).toBe(400);
    expect(await (await comment(deckId, reader, "x".repeat(501))).json()).toEqual({ error: "comment_too_long" });
    const blocked = await comment(deckId, reader, "Muerte a la Royal Base");
    expect(blocked.status).toBe(422);
    expect(await blocked.json()).toEqual({ error: "comment_not_allowed" });
  });

  it("lets the commenter, the deck owner and admins delete, but not other players", async () => {
    const author = await signIn("Author");
    const reader = await signIn("Reader");
    const stranger = await signIn("Stranger");
    const admin = await signIn("Admin", { admin: true });
    const deckId = await publish(author);
    for (const body of ["first", "second", "third"]) await comment(deckId, reader, body);
    const [first, second, third] = (await (
      await call(`/community/decks/${deckId}/comments`, "GET", author)
    ).json()) as CommunityDeckComment[];
    expect(first!.canDelete).toBe(true);

    expect((await call(`/community/decks/${deckId}/comments/${first!.id}`, "DELETE", stranger)).status).toBe(404);
    expect((await call(`/community/decks/${deckId}/comments/${first!.id}`, "DELETE", reader)).status).toBe(200);
    expect((await call(`/community/decks/${deckId}/comments/${second!.id}`, "DELETE", author)).status).toBe(200);
    const remaining = (await (
      await call(`/community/decks/${deckId}/comments/${third!.id}`, "DELETE", admin)
    ).json()) as CommunityDeckComment[];
    expect(remaining).toEqual([]);
  });

  it("answers not found for an unknown deck", async () => {
    const reader = await signIn("Reader");
    expect((await call("/community/decks/not-a-deck/comments")).status).toBe(404);
    expect((await comment("00000000-0000-4000-8000-000000000000", reader, "Hello")).status).toBe(404);
  });

  it("notifies the deck owner when another player comments", async () => {
    const author = await signIn("Author");
    const reader = await signIn("Reader");
    const deckId = await publish(author);

    await comment(deckId, reader, "Great curve!");

    const { items, unread } = await new NotificationStore(store).list(author.id);
    expect(unread).toBe(1);
    expect(items).toMatchObject([
      {
        kind: "public_deck_comment",
        payload: {
          publicDeckId: deckId,
          deckName: "Commented deck",
          commenterId: reader.id,
          commenterName: "Reader",
          excerpt: "Great curve!",
        },
      },
    ]);
    expect((await new NotificationStore(store).list(reader.id)).items).toEqual([]);
  });

  it("does not notify the deck owner about their own comments", async () => {
    const author = await signIn("Author");
    const deckId = await publish(author);

    expect((await comment(deckId, author, "Thanks for reading")).status).toBe(201);

    expect((await new NotificationStore(store).list(author.id)).items).toEqual([]);
  });

  it("does not notify the deck owner about comments from players they blocked", async () => {
    const author = await signIn("Author");
    const reader = await signIn("Reader");
    const deckId = await publish(author);
    await new BlockStore(store).block({ accountId: author.id, otherId: reader.id });

    expect((await comment(deckId, reader, "Still here")).status).toBe(201);

    expect((await new NotificationStore(store).list(author.id)).items).toEqual([]);
  });

  it("shortens a long comment without splitting an emoji", async () => {
    const author = await signIn("Author");
    const reader = await signIn("Reader");
    const deckId = await publish(author);

    expect((await comment(deckId, reader, `${"a".repeat(158)}😀 and more`)).status).toBe(201);

    const { items } = await new NotificationStore(store).list(author.id);
    expect(items).toMatchObject([{ payload: { excerpt: `${"a".repeat(158)}😀…` } }]);
  });
});
