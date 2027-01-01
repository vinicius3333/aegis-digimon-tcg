import type { Client } from "colyseus";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BotDifficulty } from "@aegis/shared/bot/BotDifficulty";
import type { CareerDeck } from "@aegis/shared/career/CareerContracts";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import type { DecisionRequest } from "@aegis/shared/protocol/events";
import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import { DECISION_CHANNEL } from "@aegis/shared/protocol/messages";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkDraftReason } from "@aegis/shared/roguelike/PerkDraftReason";
import { roguelikePrizes } from "@aegis/shared/roguelike/roguelikePrizes";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import type { Seat } from "@aegis/shared/schema/enums";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { RED_DECK } from "#api/engine/testDecks";
import type { GameEngine } from "#api/engine/GameEngine";
import { AegisRoom, type AegisJoinOptions } from "#api/rooms/AegisRoom";

type JoinParams = { room: AegisRoom; accountId: string; options?: Partial<AegisJoinOptions> };

type RoomInternals = {
  engine: GameEngine;
  perkDraftTimeout?: { execute: () => void; elapsedTime: number };
  requestDecision: (seat: Seat, request: DecisionRequest) => void;
  resendOpenPrompts: (client: Client) => void;
};

let accounts: AccountStore;
let store: CareerStore;
const rooms: AegisRoom[] = [];

class RoguelikeTestRoom extends AegisRoom {
  protected override replays() {
    return { record: async () => "local-replay" };
  }
  protected override accounts(): AccountStore {
    return accounts;
  }
}

function createRoom(): AegisRoom {
  const room = new RoguelikeTestRoom();
  room.roomId = `arena-room-${rooms.length}`;
  room.lock = vi.fn<() => Promise<void>>(async () => {});
  room.unlock = vi.fn<() => Promise<void>>(async () => {});
  room.setMatchmaking = vi.fn<() => Promise<void>>(async () => {});
  room.broadcast = vi.fn<() => boolean>(() => true) as AegisRoom["broadcast"];
  room.onCreate({ seed: 1, roguelikeRoom: true, unlimitedRoom: true });
  rooms.push(room);
  return room;
}

function getInternals(room: AegisRoom): RoomInternals {
  return room as unknown as RoomInternals;
}

async function createPlayer(name: string, starter: CareerStarter = CareerStarter.AGUMON.value): Promise<string> {
  const { id } = await accounts.accountForIdentity("discord", name, name);
  await store.start({ accountId: id, starter });
  return id;
}

async function readRun(accountId: string) {
  return (await store.getState(accountId)).profile!.roguelike!;
}

async function readDeck(accountId: string): Promise<CareerDeck> {
  return (await store.getState(accountId)).profile!.collection.decks[0]!;
}

async function prepareRun(accountId: string) {
  await store.roguelike.start({ accountId });
  await store.roguelike.choosePerk({ accountId, perk: (await readRun(accountId)).offer[0] });
  return readRun(accountId);
}

async function createReadyPlayer(name: string, starter?: CareerStarter) {
  const accountId = await createPlayer(name, starter);
  return { accountId, run: await prepareRun(accountId) };
}

async function join({ room, accountId, options }: JoinParams): Promise<Client> {
  const client = { sessionId: accountId, send: vi.fn<() => void>(), view: undefined } as unknown as Client;
  const joinOptions = {
    displayName: "Player",
    deck: RED_DECK,
    careerDeckId: (await readDeck(accountId)).id,
    authTicket: await accounts.createRoomTicket(accountId),
    ...options,
  } as AegisJoinOptions;
  if (!(await room.onAuth(client, joinOptions))) {
    throw new Error("refused");
  }
  room.clients.push(client);
  room.onJoin(client, joinOptions);
  return client;
}

function listCards(room: AegisRoom, seat: Seat): string[] {
  return [...getInternals(room).engine.stagedDecks[seat]!.mainDeck];
}

function listActive(room: AegisRoom) {
  return [...room.state.perks!.active].map(({ perk, seat }) => ({ perk, seat }));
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

it("seats both players with their own Career deck and the perks of their run, whatever the client sends", async () => {
  const [host, guest] = [
    await createReadyPlayer("Host"),
    await createReadyPlayer("Guest", CareerStarter.PATAMON.value),
  ];
  const room = createRoom();
  await join({ room, accountId: host.accountId, options: { perks: [Perk.POWER.value, Perk.RESOURCES.value] } });
  await join({ room, accountId: guest.accountId, options: { unlimited: false, allowRollback: true } });
  expect(room.state).toMatchObject({ format: "unlimited", allowRollback: false, matchTimer: true });
  expect(listActive(room)).toEqual([
    { perk: host.run.perks[0], seat: 0 },
    { perk: guest.run.perks[0], seat: 1 },
  ]);
  for (const [seat, { accountId }] of [host, guest].entries()) {
    expect(listCards(room, seat as Seat)).toEqual((await readDeck(accountId)).mainDeck);
  }
  expect(room.state.perks!.stake).toBe("full");
});

it("refuses guests, accounts without a ready run and the same account twice", async () => {
  const room = createRoom();
  const stranger = await createPlayer("Stranger");
  await expect(join({ room, accountId: stranger })).rejects.toThrow("refused");
  await expect(join({ room, accountId: stranger, options: { authTicket: undefined } })).rejects.toThrow(
    ConnectionErrorCode.ACCOUNT_REQUIRED.value,
  );
  await store.roguelike.start({ accountId: stranger });
  await expect(join({ room, accountId: stranger })).rejects.toThrow("refused");
  const { accountId } = await createReadyPlayer("Host");
  await join({ room, accountId });
  await expect(join({ room, accountId })).rejects.toThrow(ConnectionErrorCode.ALREADY_IN_MATCH.value);
});

it.each(Object.values(CareerStarter))("accepts the starter deck of a new $digimon player", async ({ value }) => {
  const { accountId } = await createReadyPlayer("Host", value);
  await expect(join({ room: createRoom(), accountId })).resolves.toBeDefined();
});

it("refuses the deck of another player and an unfinished deck", async () => {
  const [host, guest] = [await createReadyPlayer("Host"), await createReadyPlayer("Guest")];
  const { id } = await readDeck(guest.accountId);
  const room = createRoom();
  await expect(join({ room, accountId: host.accountId, options: { careerDeckId: id } })).rejects.toThrow("refused");
  const { name, mainDeck, eggDeck } = await readDeck(host.accountId);
  const careerDeckId = await store.saveDeck({
    accountId: host.accountId,
    deck: { name, mainDeck: mainDeck.slice(1), eggDeck },
  });
  await expect(join({ room, accountId: host.accountId, options: { careerDeckId } })).rejects.toThrow("refused");
});

it("keeps the copy of the deck that entered the queue", async () => {
  const { accountId } = await createReadyPlayer("Host");
  const { id, name, mainDeck, eggDeck } = await readDeck(accountId);
  const room = createRoom();
  await join({ room, accountId });
  await store.saveDeck({
    accountId,
    id,
    deck: { name: "Changed", mainDeck: mainDeck.slice(1), eggDeck: [] },
    expectedDeck: { name, mainDeck, eggDeck },
  });
  expect(listCards(room, 0)).toEqual(mainDeck);
});

it("ignores perks a client sends to another kind of room", async () => {
  const room = new RoguelikeTestRoom();
  rooms.push(room);
  room.roomId = "private-room";
  room.lock = vi.fn<() => Promise<void>>(async () => {});
  room.setMatchmaking = vi.fn<() => Promise<void>>(async () => {});
  room.broadcast = vi.fn<() => boolean>(() => true) as AegisRoom["broadcast"];
  room.onCreate({ seed: 1, private: true });
  await join({ room, accountId: await createPlayer("Host"), options: { perks: [Perk.POWER.value] } });
  expect(room.state.perks).toBeUndefined();
});

it("records the result of both runs once and pays both players", async () => {
  const [host, guest] = [await createReadyPlayer("Host"), await createReadyPlayer("Guest")];
  const room = createRoom();
  await join({ room, accountId: host.accountId });
  await join({ room, accountId: guest.accountId });
  const { engine } = getInternals(room);
  engine.applyIntent(0, { type: "ready" });
  engine.applyIntent(1, { type: "ready" });
  room.state.turnCount = 6;
  engine.applyIntent(1, { type: "surrender" });
  await vi.waitFor(async () => {
    const winner = await readRun(host.accountId);
    expect(winner).toMatchObject({ wins: 1, hearts: roguelikeRules.hearts, perks: host.run.perks });
    expect(winner.lastMatch).toMatchObject({ matchId: room.state.matchLogId, won: true, stake: "full" });
    expect(winner.lastMatch!.bits).toBeGreaterThanOrEqual(roguelikePrizes.winBits);
    const loser = await readRun(guest.accountId);
    expect(loser).toMatchObject({ wins: 0, hearts: roguelikeRules.hearts - 1, perks: [] });
    expect(loser.lastMatch).toMatchObject({ won: false, lostPerk: guest.run.perks[0] });
  });
});

it("lets a waiting player fight a bot with the deck of a rival they know and as many perks", async () => {
  const { accountId, run } = await createReadyPlayer("Host");
  const room = createRoom();
  await join({ room, accountId });
  expect(room.addBot({ botDifficulty: BotDifficulty.CASUAL.value })).toBe(true);
  const active = listActive(room);
  expect(active.filter(({ seat }) => seat === 1)).toHaveLength(run.perks.length);
  expect(listCards(room, 1)).toEqual(getCareerFoeDeck({ foeId: careerAreas[0]!.foes[0]!.id }).mainDeck);
  expect(room.state.perks!.stake).toBe("bot");
  getInternals(room).engine.applyIntent(1, { type: "surrender" });
  await vi.waitFor(async () => {
    expect(await readRun(accountId)).toMatchObject({ wins: 1, lastMatch: { stake: "bot", bits: 250 } });
  });
});

it("resends an open perk choice with the time left and picks the first perk when time runs out", async () => {
  const [host, guest] = [await createReadyPlayer("Host"), await createReadyPlayer("Guest")];
  const room = createRoom();
  const client = await join({ room, accountId: host.accountId });
  await join({ room, accountId: guest.accountId });
  const internals = getInternals(room);
  const perks = [Perk.RECOVERY.value, Perk.ALL_OUT.value];
  const answer = internals.engine.decisions.request({
    seat: 0,
    kind: "chooseOption",
    promptText: "Choose a perk",
    options: {
      choices: perks,
      perkDraft: { reason: PerkDraftReason.COMEBACK.value, perks, secondsToChoose: roguelikeRules.draftSeconds },
    },
  });
  internals.perkDraftTimeout!.elapsedTime += 10_000;
  vi.mocked(client.send).mockClear();
  internals.resendOpenPrompts(client);
  expect(client.send).toHaveBeenCalledWith(
    DECISION_CHANNEL,
    expect.objectContaining({
      options: expect.objectContaining({
        perkDraft: expect.objectContaining({ perks, secondsToChoose: roguelikeRules.draftSeconds - 10 }),
      }),
    }),
  );
  internals.perkDraftTimeout!.execute();
  expect(await answer).toEqual({ kind: "chooseOption", optionIndex: 0 });
  expect(room.state.pendingDecision).toBeUndefined();
});
