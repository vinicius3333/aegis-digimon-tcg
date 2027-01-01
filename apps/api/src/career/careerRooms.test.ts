import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClientState, type Client } from "colyseus";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { createCareerBattleId } from "@aegis/shared/career/createCareerBattleId";
import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import { CHAT_CHANNEL } from "@aegis/shared/protocol/chat";
import type { DecisionRequest } from "@aegis/shared/protocol/events";
import { DECISION_CHANNEL } from "@aegis/shared/protocol/messages";
import { RematchStatus } from "@aegis/shared/protocol/RematchStatus";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkDraftReason } from "@aegis/shared/roguelike/PerkDraftReason";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { readLastCareerMatch } from "#api/career/players/readLastCareerMatch";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import type { GameEngine } from "#api/engine/GameEngine";
import { RED_DECK } from "#api/engine/testDecks";
import { AegisRoom, type AegisJoinOptions } from "#api/rooms/AegisRoom";

let accounts: AccountStore;
let store: CareerStore;
const rooms: AegisRoom[] = [];

class CareerTestRoom extends AegisRoom {
  protected override replays() {
    return { record: async () => "local-replay" };
  }
  protected override accounts(): AccountStore {
    return accounts;
  }
}

function createRoom(options: Parameters<AegisRoom["onCreate"]>[0]): AegisRoom {
  const room = new CareerTestRoom();
  room.roomId = `career-room-${rooms.length}`;
  room.lock = vi.fn<() => Promise<void>>(async () => {});
  room.unlock = vi.fn<() => Promise<void>>(async () => {});
  room.setMatchmaking = vi.fn<() => Promise<void>>(async () => {});
  room.broadcast = vi.fn<() => boolean>(() => true) as AegisRoom["broadcast"];
  room.onCreate({ seed: 1, ...options });
  rooms.push(room);
  return room;
}

function createBattleRoom(foeId: string, seed = 1): AegisRoom {
  return createRoom({
    seed,
    botRoom: true,
    betaBattleRoom: true,
    allowFormatSelection: true,
    storyBattleId: createCareerBattleId({ foeId }),
  });
}

function createClient(sessionId: string): Client {
  return { sessionId, send: vi.fn<() => void>(), view: undefined } as unknown as Client;
}

function getEngine(room: AegisRoom): GameEngine {
  return (room as unknown as { engine: GameEngine }).engine;
}

async function createPlayer(name: string) {
  const account = await accounts.accountForIdentity("discord", name, name);
  await store.start({ accountId: account.id, starter: CareerStarter.AGUMON.value });
  return account;
}

async function join(room: AegisRoom, accountId: string, options: Partial<AegisJoinOptions>) {
  const client = createClient(accountId);
  const joinOptions = {
    displayName: "Player",
    deck: RED_DECK,
    format: room.state.format,
    authTicket: await accounts.createRoomTicket(accountId),
    ...options,
  } as AegisJoinOptions;
  const accepted = await room.onAuth(client, joinOptions).catch(() => false);
  if (accepted) {
    room.clients.push(client);
    room.onJoin(client, joinOptions);
  }
  return accepted;
}

function listCardIds(cards: Iterable<{ cardId: string }>): string {
  return [...cards].map((card) => card.cardId).join();
}

beforeEach(() => {
  accounts = new AccountStore(createMemoryPool());
  store = new CareerStore(accounts);
});

afterEach(async () => {
  for (const room of rooms.splice(0)) {
    room.onDispose();
  }
  await accounts.close();
});

describe("journey battles", () => {
  it("plays with the saved career deck instead of the deck the client sent and records the victory", async () => {
    const account = await createPlayer("tamer");
    const deckId = (await store.getState(account.id)).profile!.collection.decks[0]!.id;
    const room = createBattleRoom("agumon");
    expect(room.state.format).toBe("BT5");
    expect(
      await join(room, account.id, { storyBattleId: createCareerBattleId({ foeId: "agumon" }), careerDeckId: deckId }),
    ).toBe(true);
    expect(room.addBot()).toBe(true);
    const player = room.state.players[0]!;
    const cards = [...player.hand, ...player.security, ...player.deck].map((card) => card.cardId);
    expect(cards).toHaveLength(50);
    expect(cards.every((cardId) => cardId.startsWith("ST1-"))).toBe(true);
    expect(room.state.players[1]!.displayName).toBe("Agumon");
    getEngine(room).applyIntent(1, { type: "surrender" });
    await vi.waitFor(async () => {
      const { profile } = await store.getState(account.id);
      expect(profile!.lastReward).toMatchObject({ foeId: "agumon", won: true, matchId: room.state.matchLogId });
      expect(profile!.victories).toEqual(["agumon"]);
    });
  });

  it("refuses guests, unknown decks and foes that are still locked", async () => {
    const account = await createPlayer("tamer");
    const deckId = (await store.getState(account.id)).profile!.collection.decks[0]!.id;
    const open = { storyBattleId: createCareerBattleId({ foeId: "agumon" }) };
    const locked = { storyBattleId: createCareerBattleId({ foeId: "greymon" }) };
    expect(
      await join(createBattleRoom("agumon"), account.id, { ...open, careerDeckId: deckId, authTicket: undefined }),
    ).toBe(false);
    expect(await join(createBattleRoom("agumon"), account.id, { ...open, careerDeckId: "stolen" })).toBe(false);
    expect(await join(createBattleRoom("greymon"), account.id, { ...locked, careerDeckId: deckId })).toBe(false);
  });

  it.each(careerAreas.flatMap((region) => region.foes.map((foe) => ({ region, foe, id: foe.id }))))(
    "opens the fight against $id with its own rule",
    async ({ region, foe }) => {
      const room = createBattleRoom(foe.id);
      expect(room.state.format).toBe(region.format);
      const client = createClient("player");
      room.clients.push(client);
      room.onJoin(client, { displayName: "Player", deck: RED_DECK, format: region.format } as AegisJoinOptions);
      expect(room.addBot()).toBe(true);
      const rival = room.state.players[1]!;
      expect(rival.security).toHaveLength(foe.security ?? 5);
      expect(rival.battleArea).toHaveLength(foe.openingLevel ? 1 : 0);
      expect(room.state.players[0]!.security).toHaveLength(5);
    },
  );

  it.each(["agumon", "etemon"])("lets the player redraw the opening hand before turn one against %s", async (foeId) => {
    const room = createBattleRoom(foeId);
    const client = createClient("player");
    room.clients.push(client);
    room.onJoin(client, { displayName: "Player", deck: RED_DECK, format: room.state.format } as AegisJoinOptions);
    expect(room.addBot()).toBe(true);
    const player = room.state.players[0]!;
    expect(room.state.pendingDecision).toMatchObject({ kind: "mulligan", seat: 0 });
    expect(room.state.turnCount).toBe(0);
    const openingIds = new Set([...player.hand].map((card) => card.instanceId));

    expect(getEngine(room).applyIntent(0, { type: "mulligan", keep: false }).ok).toBe(true);
    await vi.waitFor(() => expect(room.state.pendingDecision).toMatchObject({ kind: "chooseOption", seat: 0 }));
    expect(player.hasMulliganed).toBe(true);
    expect(player.hand).toHaveLength(5);
    expect(player.security).toHaveLength(5);
    expect([...player.hand].some((card) => openingIds.has(card.instanceId))).toBe(false);
  });

  it("lets only the player choose a perk before turn one and gives the rival their own", async () => {
    const room = createBattleRoom("garurumon");
    const client = createClient("player");
    room.clients.push(client);
    room.onJoin(client, { displayName: "Player", deck: RED_DECK, format: room.state.format } as AegisJoinOptions);
    expect(room.addBot()).toBe(true);
    const readPerks = () => room.state.perks!.active.map(({ seat, perk }) => ({ seat, perk }));
    const rivalPerk = { seat: 1, perk: Perk.ASSAULT.value };
    expect(room.state.perks).toMatchObject({ anomaly: Perk.GIANT_WAVE.value });
    expect(readPerks()).toEqual([rivalPerk]);

    expect(getEngine(room).applyIntent(0, { type: "mulligan", keep: true }).ok).toBe(true);
    await vi.waitFor(() => expect(room.state.pendingDecision).toMatchObject({ kind: "chooseOption", seat: 0 }));
    expect(room.state.turnCount).toBe(0);
    const { options } = vi
      .mocked(client.send)
      .mock.calls.findLast(([type]) => (type as string) === DECISION_CHANNEL)![1] as DecisionRequest;
    expect(options?.perkDraft).toMatchObject({ reason: PerkDraftReason.OPENING.value });
    expect(options?.perkDraft?.secondsToChoose).toBeUndefined();

    const { decisionId } = room.state.pendingDecision!;
    getEngine(room).applyIntent(0, {
      type: "respondDecision",
      decisionId,
      response: { kind: "chooseOption", optionIndex: 1 },
    });
    await vi.waitFor(() => expect(room.state.turnCount).toBe(1));
    expect(readPerks()).toEqual([rivalPerk, { seat: 0, perk: options!.perkDraft!.perks[1] }]);
  });

  it("leaves the greeting and the farewell to the lines of the rival on the client", async () => {
    const room = createBattleRoom("agumon");
    const client = createClient("player");
    room.clients.push(client);
    room.onJoin(client, { displayName: "Player", deck: RED_DECK, format: room.state.format } as AegisJoinOptions);
    expect(room.addBot()).toBe(true);
    getEngine(room).applyIntent(0, { type: "surrender" });
    await vi.waitFor(() => expect(room.state.gameOver).toBe(true));
    const chat = vi.mocked(client.send).mock.calls.filter(([type]) => (type as string) === CHAT_CHANNEL);
    expect(chat).toEqual([]);
  });

  it("opens the rival of the day only for a player who has that rival today", async () => {
    const account = await createPlayer("tamer");
    const deckId = (await store.getState(account.id)).profile!.collection.decks[0]!.id;
    const storyBattleId = createCareerBattleId({ foeId: "agumon", anomaly: Perk.BRAWL.value });
    const room = createRoom({ botRoom: true, betaBattleRoom: true, allowFormatSelection: true, storyBattleId });
    expect(await join(room, account.id, { storyBattleId, careerDeckId: deckId })).toBe(false);
  });

  it("deals both players a new opening hand and security stack in every fight", () => {
    const fights = [1, 2, 3, 4].map((seed) => {
      const room = createBattleRoom("palmon", seed);
      const client = createClient("player");
      room.clients.push(client);
      room.onJoin(client, {
        displayName: "Player",
        deck: RED_DECK,
        format: "BT5",
      } as AegisJoinOptions);
      expect(room.addBot()).toBe(true);
      return [...room.state.players].flatMap(({ hand, security }) => [listCardIds(hand), listCardIds(security)]);
    });
    for (const pile of [0, 1, 2, 3]) {
      expect(new Set(fights.map((fight) => fight[pile])).size).toBeGreaterThan(1);
    }
  });
});

describe("friend matches", () => {
  const settings = { careerPrivateRoom: true, private: true };

  async function createFriend(name: string) {
    const { id: accountId } = await createPlayer(name);
    const careerDeckId = (await store.getState(accountId)).profile!.collection.decks[0]!.id;
    return { accountId, careerDeckId };
  }

  function readLastMatch(accountId: string) {
    return readLastCareerMatch({ db: accounts.pool, accountId });
  }

  it("plays a single Standard game with both saved Journey decks and pays the result", async () => {
    const host = await createFriend("host");
    const guest = await createFriend("guest");
    const room = createRoom({ ...settings, format: "BT5", bestOf: 3, unlimited: true });
    const { roomCode, matchLogId } = room.state;
    expect(room.state).toMatchObject({ format: "standard", unlimited: false });
    expect(room.state.series.bestOf).toBe(1);
    expect(await join(room, host.accountId, { careerDeckId: host.careerDeckId })).toBe(true);
    expect(room.privateRoomInfo()).toMatchObject({ isCareer: true, waiting: true, hostAccountId: host.accountId });
    expect(room.addBot()).toBe(false);
    expect(await join(room, guest.accountId, { careerDeckId: guest.careerDeckId })).toBe(false);
    expect(await join(room, guest.accountId, { careerDeckId: guest.careerDeckId, roomCode })).toBe(true);
    const engine = getEngine(room);
    engine.applyIntent(0, { type: "ready" });
    engine.applyIntent(1, { type: "ready" });
    for (const { hand, security, deck } of room.state.players) {
      const cardIds = [...hand, ...security, ...deck].map(({ cardId }) => cardId);
      expect(cardIds).toHaveLength(50);
      expect(cardIds.every((cardId) => cardId.startsWith("ST1-"))).toBe(true);
    }
    engine.applyIntent(1, { type: "surrender" });
    await vi.waitFor(async () => {
      expect(await readLastMatch(host.accountId)).toMatchObject({
        matchId: matchLogId,
        kind: "friend",
        outcome: "win",
        isPaid: true,
      });
      expect(await readLastMatch(guest.accountId)).toMatchObject({ outcome: "loss", isPaid: false });
    });
    expect(room.state.series.rematchStatus).toBe(RematchStatus.NONE.value);
  });

  it("refuses guests, missing decks, hand-made lists, decks of another player and a second seat", async () => {
    const host = await createFriend("host");
    const guest = await createFriend("guest");
    const room = createRoom(settings);
    const { roomCode } = room.state;
    expect(await join(room, host.accountId, { careerDeckId: host.careerDeckId, authTicket: undefined })).toBe(false);
    expect(await join(room, host.accountId, { careerDeckId: host.careerDeckId })).toBe(true);
    expect(await join(room, host.accountId, { careerDeckId: host.careerDeckId, roomCode })).toBe(false);
    expect(await join(room, guest.accountId, { roomCode })).toBe(false);
    expect(await join(room, guest.accountId, { deck: RED_DECK, deckId: guest.careerDeckId, roomCode })).toBe(false);
    expect(await join(room, guest.accountId, { careerDeckId: host.careerDeckId, roomCode })).toBe(false);
    expect(await join(room, guest.accountId, { careerDeckId: guest.careerDeckId, roomCode })).toBe(true);
  });

  it("refuses a player who has not started Career", async () => {
    const { id } = await accounts.accountForIdentity("discord", "newcomer", "Newcomer");
    expect(await join(createRoom(settings), id, { careerDeckId: "anything" })).toBe(false);
  });
});

describe("two joins of one account at the same moment", () => {
  type Entry = { accountId: string; careerDeckId?: string };

  const friendRoom = { careerPrivateRoom: true, private: true };
  const casualRoom = { allowFormatSelection: true, format: "BT10" as const };

  async function enterJourney(name: string): Promise<Entry> {
    const { id: accountId } = await createPlayer(name);
    const { profile } = await store.getState(accountId);
    return { accountId, careerDeckId: profile!.collection.decks[0]!.id };
  }

  async function createOptions(room: AegisRoom, { accountId, careerDeckId }: Entry): Promise<AegisJoinOptions> {
    return {
      displayName: "Player",
      deck: RED_DECK,
      format: room.state.format as AegisJoinOptions["format"],
      roomCode: room.state.roomCode,
      authTicket: await accounts.createRoomTicket(accountId),
      careerDeckId,
    };
  }

  async function countClaims(accountId: string): Promise<number> {
    const { rows } = await accounts.pool.query("SELECT 1 FROM account_active_rooms WHERE account_id=$1", [accountId]);
    return rows.length;
  }

  it.each([
    { kind: "a friend room", settings: friendRoom },
    { kind: "the casual queue", settings: casualRoom },
  ])("seats only the first of them in $kind", async ({ settings }) => {
    const entry = await enterJourney("tamer");
    const room = createRoom(settings);
    const options = [await createOptions(room, entry), await createOptions(room, entry)];
    const [first, second] = await Promise.allSettled(
      options.map((joinOptions, index) => room.onAuth(createClient(`tab-${index}`), joinOptions)),
    );
    expect(first).toMatchObject({ status: "fulfilled", value: true });
    expect(second).toMatchObject({
      status: "rejected",
      reason: { message: ConnectionErrorCode.ALREADY_IN_MATCH.value },
    });
  });

  it("lets the account in again after a join that failed or was refused", async () => {
    const entry = await enterJourney("tamer");
    const room = createRoom(friendRoom);
    const broken = await createOptions(room, { ...entry, careerDeckId: "stolen" });
    const valid = await createOptions(room, entry);
    const results = await Promise.allSettled([
      room.onAuth(createClient("broken"), broken),
      room.onAuth(createClient("early"), valid),
    ]);
    expect(results).toMatchObject([{ status: "fulfilled", value: false }, { status: "rejected" }]);
    expect(await room.onAuth(createClient("retry"), await createOptions(room, entry))).toBe(true);
  });

  it("does not make the player wait for a tab that closed while it was joining", async () => {
    const entry = await enterJourney("tamer");
    const room = createRoom(casualRoom);
    const closedTab = createClient("closed");
    const abandoned = room.onAuth(closedTab, await createOptions(room, entry));
    closedTab.state = ClientState.LEAVING;
    const options = await createOptions(room, entry);
    expect(await room.onAuth(createClient("open"), options)).toBe(true);
    expect(await abandoned).toBe(false);
    expect(await countClaims(entry.accountId)).toBe(1);
  });
});
