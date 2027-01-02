import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { ClientState, matchMaker, Protocol, Server, type Client } from "colyseus";
import { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import {
  ROOM_TYPE,
  ROOM_TYPE_BETA,
  ROOM_TYPE_BOT,
  ROOM_TYPE_MANUAL,
  ROOM_TYPE_PRIVATE,
  ROOM_TYPE_ROGUELIKE,
  ROOM_TYPE_UNLIMITED,
} from "@aegis/shared/protocol/messages";
import { PAGE_EXIT_CLOSE_CODE } from "@aegis/shared/protocol/pageExitCloseCode";
import { AccountStore, type Account } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { createGameTransport } from "#api/connections/createGameTransport";
import type { GameEngine } from "#api/engine/GameEngine";
import { RED_DECK } from "#api/engine/testDecks";
import { AegisRoom, type AegisJoinOptions } from "#api/rooms/AegisRoom";
import { defineAegisRooms } from "#api/rooms/defineAegisRooms";

type SearchParams = { player: Account; roomType: string };
type Reservation = { roomId: string; processId: string; sessionId: string };
type ConnectParams = { reservation: Reservation; reconnectionToken?: string };
type Search = { roomId: string; socket: WebSocket; reconnectionToken: string };

const connectionString = process.env.POSTGRES_TEST_URL;
const schema = `single_search_${randomUUID().replaceAll("-", "")}`;
const JOIN_REFUSED = ConnectionErrorCode.ALREADY_IN_MATCH.value;
const optionsByRoomType: Record<string, Partial<AegisJoinOptions>> = {
  [ROOM_TYPE]: { format: "BT10" },
  [ROOM_TYPE_BETA]: { format: "standard", betaBattleMode: true },
  [ROOM_TYPE_BOT]: { format: "BT10" },
  [ROOM_TYPE_MANUAL]: { format: "BT10", gameMode: "manual" },
  [ROOM_TYPE_PRIVATE]: { format: "BT10" },
  [ROOM_TYPE_UNLIMITED]: { format: "unlimited", unlimited: true },
};

let admin: Pool;
let accounts: AccountStore;
let server: Server;
let port: number;
let sockets: WebSocket[];

class SearchTestRoom extends AegisRoom {
  protected override accounts(): AccountStore {
    return accounts;
  }
  protected override replays() {
    return { record: async () => "local-replay" };
  }
}

function createPlayer(name: string): Promise<Account> {
  return accounts.accountForIdentity("discord", randomUUID(), name);
}

async function prepareRun({ player, roomType }: SearchParams): Promise<void> {
  if (roomType !== ROOM_TYPE_ROGUELIKE) {
    return;
  }
  const accountId = player.id;
  const career = new CareerStore(accounts);
  const readRun = async () => (await career.getState(accountId)).profile!.roguelike!;
  await career.start({ accountId, starter: CareerStarter.AGUMON.value });
  await career.roguelike.start({ accountId });
  await career.roguelike.choosePerk({ accountId, perk: (await readRun()).offer[0] });
}

async function reserve(path: string, body: object): Promise<Reservation> {
  const response = await fetch(`http://127.0.0.1:${port}/matchmake/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  expect(response.ok).toBe(true);
  return (await response.json()) as Reservation;
}

async function connect({ reservation, reconnectionToken }: ConnectParams): Promise<Search> {
  const { processId, roomId, sessionId } = reservation;
  const query = new URLSearchParams({ sessionId, ...(reconnectionToken ? { reconnectionToken } : {}) });
  const socket = new WebSocket(`ws://127.0.0.1:${port}/${processId}/${roomId}?${query.toString()}`);
  sockets.push(socket);
  socket.binaryType = "arraybuffer";
  return new Promise<Search>((resolve, reject) => {
    socket.addEventListener("close", ({ code, reason }) => reject(new Error(`${code} ${reason}`)));
    socket.addEventListener(
      "message",
      ({ data }) => {
        const bytes = Buffer.from(data as ArrayBuffer);
        if (bytes[0] !== Protocol.JOIN_ROOM) {
          reject(new Error(bytes.toString("utf8")));
          return;
        }
        socket.send(new Uint8Array([Protocol.JOIN_ROOM]));
        resolve({ roomId, socket, reconnectionToken: bytes.toString("utf8", 2, 2 + bytes[1]!) });
      },
      { once: true },
    );
  });
}

async function reserveSearch({ player, roomType }: SearchParams): Promise<Reservation> {
  const { profile } = await new CareerStore(accounts).getState(player.id);
  return reserve(`joinOrCreate/${roomType}`, {
    displayName: "Player",
    deck: RED_DECK,
    careerDeckId: profile?.collection.decks[0]?.id,
    authTicket: await accounts.createRoomTicket(player.id),
    ...optionsByRoomType[roomType],
  });
}

async function search(params: SearchParams): Promise<Search> {
  return connect({ reservation: await reserveSearch(params) });
}

function getEngine(roomId: string): GameEngine {
  return (matchMaker.getLocalRoomById(roomId) as unknown as { engine: GameEngine }).engine;
}

beforeAll(async () => {
  if (!connectionString) {
    throw new Error("POSTGRES_TEST_URL required");
  }
  admin = new Pool({ connectionString });
  await admin.query(`CREATE SCHEMA ${schema}`);
  accounts = new AccountStore(new Pool({ connectionString, options: `-c search_path=${schema}` }));
  await accounts.ensureReady();
}, 60_000);

afterAll(async () => {
  await accounts?.close();
  await admin?.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await admin?.end();
});

beforeEach(async () => {
  vi.stubEnv("AEGIS_RANKED_ENABLED", "false");
  sockets = [];
  const http = createServer();
  server = new Server({ transport: createGameTransport({ server: http }), gracefullyShutdown: false });
  defineAegisRooms({
    define: ((name: string, room: typeof AegisRoom, options: object) =>
      server.define(name, room === AegisRoom ? SearchTestRoom : room, options)) as Server["define"],
  });
  await server.listen(0, "127.0.0.1");
  port = (http.address() as AddressInfo).port;
});

afterEach(async () => {
  for (const socket of sockets) {
    socket.close();
  }
  await server.gracefullyShutdown(false);
  vi.unstubAllEnvs();
});

describe("one matchmaking search per account while ranked is off", () => {
  it("refuses a second queue, accepts a reconnect to the first and frees the account when it ends", async () => {
    const player = await createPlayer("tamer");
    const first = await search({ player, roomType: ROOM_TYPE });
    await expect(search({ player, roomType: ROOM_TYPE_UNLIMITED })).rejects.toThrow(JOIN_REFUSED);

    first.socket.close(PAGE_EXIT_CLOSE_CODE);
    const room = matchMaker.getLocalRoomById(first.roomId) as AegisRoom;
    await vi.waitFor(() => expect(room.state.players[0]!.connected).toBe(false));
    await expect(search({ player, roomType: ROOM_TYPE_UNLIMITED })).rejects.toThrow(JOIN_REFUSED);
    const { reconnectionToken } = first;
    const reservation = await reserve(`reconnect/${first.roomId}`, { reconnectionToken });
    const resumed = await connect({ reservation, reconnectionToken });
    await vi.waitFor(() => expect(room.state.players[0]!.connected).toBe(true));

    resumed.socket.send(new Uint8Array([Protocol.LEAVE_ROOM]));
    await vi.waitFor(() => expect(matchMaker.getLocalRoomById(first.roomId)).toBeUndefined());
    await expect(search({ player, roomType: ROOM_TYPE_UNLIMITED })).resolves.toBeDefined();
  });

  it.each([ROOM_TYPE, ROOM_TYPE_UNLIMITED, ROOM_TYPE_BETA, ROOM_TYPE_MANUAL])(
    "refuses %s during an Unlimited search and still accepts another account there",
    async (roomType) => {
      const [player, rival] = [await createPlayer("tamer"), await createPlayer("rival")];
      await search({ player, roomType: ROOM_TYPE_UNLIMITED });
      await expect(search({ player, roomType })).rejects.toThrow(JOIN_REFUSED);
      await expect(search({ player: rival, roomType })).resolves.toBeDefined();
    },
  );

  it.each([ROOM_TYPE, ROOM_TYPE_UNLIMITED, ROOM_TYPE_ROGUELIKE])(
    "never seats an account against itself in %s when two tabs connect together",
    async (roomType) => {
      const [player, rival] = [await createPlayer("tamer"), await createPlayer("rival")];
      await prepareRun({ player, roomType });
      await prepareRun({ player: rival, roomType });
      const reservations = [await reserveSearch({ player, roomType }), await reserveSearch({ player, roomType })];
      expect(reservations[1]!.roomId).toBe(reservations[0]!.roomId);
      const results = await Promise.allSettled(reservations.map((reservation) => connect({ reservation })));
      expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
      expect(results.find(({ status }) => status === "rejected")).toMatchObject({
        reason: { message: expect.stringContaining(JOIN_REFUSED) },
      });
      const { roomId } = await search({ player: rival, roomType });
      expect(roomId).toBe(reservations[0]!.roomId);
      const { players } = (matchMaker.getLocalRoomById(roomId) as AegisRoom).state;
      expect(new Set(players.map(({ displayName }) => displayName)).size).toBe(2);
    },
  );

  it("keeps refusing during the live match and accepts a new search once it is over", async () => {
    const [player, rival] = [await createPlayer("tamer"), await createPlayer("rival")];
    const { roomId } = await search({ player, roomType: ROOM_TYPE_UNLIMITED });
    expect((await search({ player: rival, roomType: ROOM_TYPE_UNLIMITED })).roomId).toBe(roomId);
    const engine = getEngine(roomId);
    engine.applyIntent(0, { type: "ready" });
    engine.applyIntent(1, { type: "ready" });
    await expect(search({ player, roomType: ROOM_TYPE })).rejects.toThrow(JOIN_REFUSED);

    engine.applyIntent(1, { type: "surrender" });
    await vi.waitFor(async () => {
      expect(
        (await accounts.pool.query("SELECT 1 FROM account_active_rooms WHERE account_id=$1", [player.id])).rowCount,
      ).toBe(0);
    });
    await expect(search({ player, roomType: ROOM_TYPE })).resolves.toBeDefined();
  });

  it("leaves bot and private rooms open during a search", async () => {
    const player = await createPlayer("tamer");
    await search({ player, roomType: ROOM_TYPE });
    await expect(search({ player, roomType: ROOM_TYPE_BOT })).resolves.toBeDefined();
    await expect(search({ player, roomType: ROOM_TYPE_PRIVATE })).resolves.toBeDefined();
  });

  it("frees an account whose socket closed while a waiting room was admitting it", async () => {
    const [player, rival] = [await createPlayer("tamer"), await createPlayer("rival")];
    const { roomId } = await search({ player: rival, roomType: ROOM_TYPE });
    const closed = { sessionId: "closed", state: ClientState.LEAVING } as unknown as Client;
    const options = {
      displayName: "Player",
      deck: RED_DECK,
      authTicket: await accounts.createRoomTicket(player.id),
      ...optionsByRoomType[ROOM_TYPE],
    } as AegisJoinOptions;
    const room = matchMaker.getLocalRoomById(roomId) as AegisRoom;
    expect(await room.onAuth(closed, options)).toBe(false);
    await expect(search({ player, roomType: ROOM_TYPE_UNLIMITED })).resolves.toBeDefined();
  });
});
