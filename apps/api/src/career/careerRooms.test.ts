import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Client } from "colyseus";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { createCareerBattleId } from "@aegis/shared/career/createCareerBattleId";
import { RematchStatus } from "@aegis/shared/protocol/RematchStatus";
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
    await vi.waitFor(() => expect(room.state.turnCount).toBe(1));
    expect(player.hasMulliganed).toBe(true);
    expect(player.hand).toHaveLength(5);
    expect(player.security).toHaveLength(5);
    expect([...player.hand].some((card) => openingIds.has(card.instanceId))).toBe(false);
  });

  it("deals both players a new opening hand and security stack in every fight", () => {
    const fights = [1, 2, 3, 4].map((seed) => {
      const room = createBattleRoom("palmon", seed);
      const client = createClient("player");
      room.clients.push(client);
      room.onJoin(client, {
        displayName: "Player",
        deck: RED_DECK,
        format: CareerLeagueBand.BT5.value,
      } as AegisJoinOptions);
      expect(room.addBot()).toBe(true);
      return [...room.state.players].flatMap(({ hand, security }) => [listCardIds(hand), listCardIds(security)]);
    });
    for (const pile of [0, 1, 2, 3]) {
      expect(new Set(fights.map((fight) => fight[pile])).size).toBeGreaterThan(1);
    }
  });
});

describe("league matches", () => {
  it("refuses to create a historical Career queue", () => {
    expect(() =>
      createRoom({ careerLeagueRoom: true, allowFormatSelection: true, format: CareerLeagueBand.BT5.value }),
    ).toThrow("Standard");
  });

  it("seats two Career decks in the Standard queue and rates the result", async () => {
    const players = [await createPlayer("tamer"), await createPlayer("rival")];
    const room = createRoom({ careerLeagueRoom: true, format: CareerLeagueBand.STANDARD.value, bestOf: 3 });
    expect(room.state.matchTimer).toBe(true);
    expect(room.state.series.bestOf).toBe(1);
    for (const [index, account] of players.entries()) {
      await completeCareerJourney({ accounts, accountId: account.id });
      await store.league.join({
        season: store.league.getSeason(),
        accountId: account.id,
        starter: CareerStarter.GABUMON.value,
      });
      const deckId = (await store.getState(account.id)).league.entry!.collection.decks[0]!.id;
      expect(await join(room, account.id, { careerDeckId: "stolen" })).toBe(false);
      expect(await join(room, account.id, { careerDeckId: deckId, displayName: `Player ${index}` })).toBe(true);
    }
    const engine = getEngine(room);
    engine.applyIntent(0, { type: "ready" });
    engine.applyIntent(1, { type: "ready" });
    engine.applyIntent(1, { type: "surrender" });
    await vi.waitFor(async () => {
      expect((await store.getState(players[0]!.id)).league.entry).toMatchObject({ rating: 1016, wins: 1 });
      expect((await store.getState(players[1]!.id)).league.entry).toMatchObject({ rating: 984, losses: 1 });
    });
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
    const room = createRoom({ ...settings, format: CareerLeagueBand.BT5.value, bestOf: 3, unlimited: true });
    const { roomCode, matchLogId } = room.state;
    expect(room.state).toMatchObject({ format: CareerLeagueBand.STANDARD.value, unlimited: false });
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

it.each([1, 2])("closes a waiting Ranked room with %i unready players at season end", async (players) => {
  const { startsAt, weekMs, weeks } = careerLeagueCalendar;
  const boundary = startsAt + weekMs * weeks;
  let now = boundary - 2000;
  const currentTime = vi.spyOn(Date, "now").mockImplementation(() => now);
  try {
    store = new CareerStore(accounts, { now: () => now });
    const settings = { careerLeagueRoom: true, format: CareerLeagueBand.STANDARD.value };
    const waiting = createRoom(settings);
    waiting.disconnect = vi.fn<AegisRoom["disconnect"]>(async () => {});
    async function enterLeague(name: string) {
      const { id: accountId } = await createPlayer(name);
      await completeCareerJourney({ accounts, accountId });
      await store.league.join({ season: store.league.getSeason(), accountId, starter: CareerStarter.AGUMON.value });
      const { league } = await store.getState(accountId);
      return { accountId, options: { careerDeckId: league.entry!.collection.decks[0]!.id } };
    }
    const seated = [];
    for (let index = 0; index < players; index++) {
      const entrant = await enterLeague("before-" + index);
      seated.push(await join(waiting, entrant.accountId, entrant.options));
    }
    expect(seated).toEqual(Array.from({ length: players }, () => true));
    now = boundary + 2000;
    const second = await enterLeague("after");
    expect(await join(waiting, second.accountId, second.options)).toBe(false);
    waiting.clock.tick();
    expect(waiting.disconnect).toHaveBeenCalledOnce();
    expect(await join(createRoom(settings), second.accountId, second.options)).toBe(true);
  } finally {
    currentTime.mockRestore();
  }
});
