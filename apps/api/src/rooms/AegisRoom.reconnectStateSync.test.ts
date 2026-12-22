import { INTENT_RECEIPT_CHANNEL } from "@aegis/shared/protocol/intentReceipt";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClientState, CloseCode, Protocol, type Client } from "colyseus";
import { $refId, Decoder, type Encoder } from "@colyseus/schema";
import { Phase, type Intent, type Seat } from "@aegis/shared";
import { CONTINUE_VS_BOT_CHANNEL } from "@aegis/shared/protocol/continueVsBotChannel";
import { RollbackKind } from "@aegis/shared/protocol/RollbackKind";
import { GameState } from "@aegis/shared/schema/GameState";
import type { ScenarioFixture } from "#api/engine/scenario/types";
import { AegisRoom } from "#api/rooms/AegisRoom";
import { RED_DECK, BLUE_DECK } from "#api/engine/testDecks";
import matchRollbackFixture from "#api/engine/scenarios/matchRollback.fixture";
import optionAwaitingTargetFixture from "#api/engine/scenarios/option-awaiting-target-when-opponent-surrenders.fixture";
import type { GameEngine } from "#api/engine/GameEngine";
import type { BotPlayer } from "#api/bot/BotPlayer";

type RefTree = { ref: Record<symbol, number> };

const rooms: AegisRoom[] = [];

async function idle() {
  await new Promise<void>((resolve) => setImmediate(resolve));
  await new Promise<void>((resolve) => setImmediate(resolve));
}

function engine(room: AegisRoom): GameEngine {
  return Reflect.get(room, "engine");
}

function bots(room: AegisRoom): (BotPlayer | undefined)[] {
  return Reflect.get(room, "bots");
}

function send(room: AegisRoom, seat: Seat, intent: Intent) {
  return Reflect.get(room, "applyLoggedIntent").call(room, seat, intent);
}

function misplacedRefIds(room: AegisRoom): string[] {
  const encoder = Reflect.get(room, "_serializer").encoder as Encoder<GameState>;
  const root = encoder.root as unknown as { nextUniqueId: number; changeTrees: Record<number, RefTree | undefined> };
  return Object.entries(root.changeTrees).flatMap(([id, tree]) =>
    tree && (tree.ref[$refId as unknown as symbol] !== Number(id) || Number(id) >= root.nextUniqueId)
      ? [`${id}:${tree.ref.constructor.name}`]
      : [],
  );
}

async function startWatchedMatch(fixture: ScenarioFixture, options: Record<string, unknown> = {}) {
  const room = new AegisRoom();
  Reflect.get(room, "__init").call(room);
  room.setPatchRate(null);
  rooms.push(room);
  room.lock = vi.fn<typeof room.lock>(async () => {});
  room.unlock = vi.fn<typeof room.unlock>(async () => {});
  room.setMatchmaking = vi.fn<typeof room.setMatchmaking>(async () => {});
  Reflect.set(room, "accounts", () => ({ recordRecentMatch: async () => {} }));
  Reflect.set(room, "recordRecentResults", async () => {});
  Reflect.set(room, "recordAuthoritativeResult", async () => {});
  const messageSpy = vi.spyOn(room, "onMessage");
  await room.onCreate({ seed: 0, ...options });
  const decoders: Decoder<GameState>[] = [];
  const decodeErrors: string[] = [];
  const stateMessages: Protocol[][] = [[], []];
  const clients = ([0, 1] as const).map((seat) => {
    decoders[seat] = new Decoder(new GameState());
    const receive = (bytes: Uint8Array) => {
      const data = new Uint8Array(bytes);
      if (data[0] !== Protocol.ROOM_STATE && data[0] !== Protocol.ROOM_STATE_PATCH) return;
      stateMessages[seat]!.push(data[0]);
      try {
        decoders[seat]!.decode(data, { offset: 1 });
      } catch (error) {
        decodeErrors.push(`seat ${seat}: ${String(error)}`);
      }
    };
    return {
      sessionId: `seat-${seat}`,
      state: ClientState.JOINED,
      send: vi.fn<Client["send"]>(),
      raw: vi.fn<(bytes: Uint8Array) => void>(receive),
      enqueueRaw: vi.fn<(bytes: Uint8Array) => void>(receive),
    } as unknown as Client;
  });
  for (const [seat, client] of clients.entries()) {
    room.clients.push(client);
    room.onJoin(client, { displayName: `Player ${seat}`, deck: seat === 0 ? RED_DECK : BLUE_DECK });
  }
  Reflect.set(room, "scenarioFixture", structuredClone(fixture));
  Reflect.get(room, "startScenarioNow").call(room);
  await idle();
  for (const client of clients) Reflect.get(room, "sendFullState").call(room, client);
  room.broadcastPatch();
  const onAnyMessage = messageSpy.mock.calls.find(([type]) => type === "*")![1] as (
    client: Client,
    type: string,
    payload?: unknown,
  ) => void;
  return {
    room,
    clients,
    decodeErrors,
    decodedState: (seat: Seat) => decoders[seat]!.state,
    patch: () => room.broadcastPatch(),
    reconnect: (seat: Seat) => {
      decoders[seat] = new Decoder(new GameState());
      Reflect.get(room, "assignView").call(room, clients[seat], seat);
      Reflect.get(room, "sendFullState").call(room, clients[seat]);
      room.broadcastPatch();
    },
    resetDecoder: (seat: Seat) => {
      decoders[seat] = new Decoder(new GameState());
      stateMessages[seat] = [];
    },
    stateMessagesSinceReset: (seat: Seat) => stateMessages[seat]!,
    receive: async (client: Client, type: string, payload?: unknown) => {
      onAnyMessage(client, type, payload);
      await vi.waitFor(() => expect(room.state.rollbackBusy).toBe(false), { timeout: 15_000 });
      await idle();
    },
  };
}

function battleAreaIds(state: GameState, seat: Seat): string[] {
  return state.players[seat]!.battleArea.map((permanent) => permanent.permanentId);
}

afterEach(() => {
  for (const room of rooms.splice(0)) {
    room.state.gameOver = true;
    engine(room).decisions.cancel();
    engine(room).mainPhase.abort();
    engine(room).breeding.abort();
    for (const bot of bots(room)) bot?.dispose();
    room.onDispose();
    room.clock.stop();
  }
});

describe("state sync for players who stay or reconnect", () => {
  it("acknowledges a move only to its sender and keeps the receipt out of the engine", async () => {
    const match = await startWatchedMatch(matchRollbackFixture);
    const [player, opponent] = match.clients;
    const apply = vi.spyOn(engine(match.room), "applyIntent");
    await match.receive(player!, "hatchEgg", { receiptId: 17 });
    expect(apply).toHaveBeenCalledWith(0, { type: "hatchEgg" });
    expect(player!.send).toHaveBeenCalledWith(INTENT_RECEIPT_CHANNEL, 17);
    expect(opponent!.send).not.toHaveBeenCalledWith(INTENT_RECEIPT_CHANNEL, 17);
    await match.receive(player!, "attack", { receiptId: 18 });
    expect(player!.send).toHaveBeenCalledWith(INTENT_RECEIPT_CHANNEL, 18);
    await match.receive(player!, "attack", { receiptId: "invalid" });
    expect(player!.send).not.toHaveBeenCalledWith(INTENT_RECEIPT_CHANNEL, "invalid");
  });

  it("decodes every patch and a reconnect's full state through an accepted rollback", async () => {
    const match = await startWatchedMatch(matchRollbackFixture, { allowRollback: true });
    const { room, clients } = match;
    send(room, 0, { type: "hatchEgg" });
    await idle();
    match.patch();
    await Reflect.get(room, "handleRollback").call(room, clients[0], {
      type: "request",
      kind: RollbackKind.ACTION.value,
      revision: room.state.rollbackRevision,
    });
    match.patch();
    match.resetDecoder(0);
    match.resetDecoder(1);
    await Reflect.get(room, "handleRollback").call(room, clients[1], {
      type: "respond",
      accept: true,
      requestId: room.state.rollbackRequestId,
      revision: room.state.rollbackRevision,
    });
    await idle();
    expect(match.stateMessagesSinceReset(0)).toEqual([Protocol.ROOM_STATE]);
    expect(match.stateMessagesSinceReset(1)).toEqual([Protocol.ROOM_STATE]);
    expect(misplacedRefIds(room)).toEqual([]);

    send(room, 0, { type: "hatchEgg" });
    await idle();
    match.patch();
    match.reconnect(1);

    expect(match.decodeErrors).toEqual([]);
    expect(match.decodedState(0).players[0]!.breeding?.permanentId).toBe(room.state.players[0]!.breeding?.permanentId);
    expect(match.decodedState(1).players[0]!.breeding?.permanentId).toBe(room.state.players[0]!.breeding?.permanentId);
  });

  it("keeps the remaining player in sync when a bot takes over while their Option awaits a target", async () => {
    const match = await startWatchedMatch(optionAwaitingTargetFixture);
    const { room, clients } = match;
    if (room.state.phase === Phase.Breeding) send(room, 0, { type: "endPhase" });
    await idle();
    const option = room.state.players[0]!.hand.find((card) => card.cardId === "BT1-092")!;
    expect(send(room, 0, { type: "playCard", instanceId: option.instanceId })).toEqual({ ok: true });
    await idle();
    match.patch();
    expect(room.state.pendingDecision?.seat).toBe(0);
    expect(room.state.players[0]!.resolvingOption?.cardId).toBe("BT1-092");

    expect(send(room, 1, { type: "surrender" })).toEqual({ ok: true });
    await idle();
    match.patch();
    room.clients.splice(room.clients.indexOf(clients[1]!), 1);
    await room.onLeave(clients[1]!, CloseCode.CONSENTED);
    await idle();
    match.patch();
    match.resetDecoder(0);
    await match.receive(clients[0]!, CONTINUE_VS_BOT_CHANNEL);
    expect(match.stateMessagesSinceReset(0)).toEqual([Protocol.ROOM_STATE]);
    match.patch();

    expect(room.state.gameOver).toBe(false);
    expect(room.state.players[0]!.resolvingOption?.cardId).toBe("BT1-092");
    expect(misplacedRefIds(room)).toEqual([]);
    const decision = room.state.pendingDecision!;
    const target = room.state.players[0]!.battleArea[0]!.permanentId;
    expect(
      send(room, 0, {
        type: "respondDecision",
        decisionId: decision.decisionId,
        response: { kind: "chooseTargets", instanceIds: [target] },
      } as Intent),
    ).toEqual({ ok: true });
    await idle();
    match.patch();
    match.reconnect(0);

    expect(match.decodeErrors).toEqual([]);
    expect(misplacedRefIds(room)).toEqual([]);
    expect(match.decodedState(0).gameOver).toBe(false);
    expect(match.decodedState(0).players[0]!.resolvingOption).toBeUndefined();
    expect(battleAreaIds(match.decodedState(0), 0)).toEqual(battleAreaIds(room.state, 0));
  });
});
