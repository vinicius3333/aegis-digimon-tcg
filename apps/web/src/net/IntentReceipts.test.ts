import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { INTENT_RECEIPT_CHANNEL } from "@aegis/shared/protocol/intentReceipt";
import { IntentReceipts } from "@/net/IntentReceipts";
import { clearPendingIntents, flushIntents, sendIntent, type AegisRoom } from "@/net/client";

async function createSession(supportsReceipts = true) {
  const send = vi.fn<(type: string, payload: { receiptId: number }) => void>();
  const onDelay = vi.fn<(delayed: boolean) => void>();
  const onUnconfirmed = vi.fn<() => void>();
  const connection = { isOpen: true };
  const onMessage = vi.fn<(channel: string, receive: (id: number) => void) => void>();
  const room = {
    state: { rollbackRevision: 2 },
    connection,
    send,
    onMessage,
    request: async () => {
      if (!supportsReceipts) {
        throw new Error("no_handler");
      }
      return true;
    },
  } as unknown as AegisRoom;
  const receipts = new IntentReceipts({ room, onDelay, onUnconfirmed });
  await Promise.resolve();
  expect(onMessage).toHaveBeenCalledWith(INTENT_RECEIPT_CHANNEL, expect.any(Function));
  return { room, connection, send, onDelay, onUnconfirmed, receipts, confirm: onMessage.mock.calls[0]![1] };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  clearPendingIntents();
  vi.useRealTimers();
});

it("tracks replies separately and clears the warning when the delayed move is acknowledged", async () => {
  const { room, send, onDelay, onUnconfirmed, confirm, receipts } = await createSession();
  sendIntent(room, { type: "attack", attackerPermanentId: "attacker", target: { kind: "player" } });
  sendIntent(room, { type: "digivolve", instanceId: "card", permanentId: "base" });
  const first = send.mock.calls[0]![1].receiptId;
  const second = send.mock.calls[1]![1].receiptId;
  expect(first).not.toEqual(second);
  confirm(second);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(onDelay).toHaveBeenLastCalledWith(true);
  confirm(second);
  expect(onDelay).toHaveBeenLastCalledWith(true);
  confirm(first);
  expect(onDelay).toHaveBeenLastCalledWith(false);
  receipts.stop();
  await vi.advanceTimersByTimeAsync(12_000);
  expect(onUnconfirmed).not.toHaveBeenCalled();
});

it("does not retry an unconfirmed play on a new connection or accept late receipts from the old one", async () => {
  const old = await createSession();
  sendIntent(old.room, { type: "playCard", instanceId: "card" });
  old.connection.isOpen = false;
  sendIntent(old.room, { type: "endPhase" });
  old.receipts.stop();
  sendIntent(old.room, { type: "endPhase" });
  expect(old.onUnconfirmed).toHaveBeenCalledOnce();
  const next = await createSession();
  flushIntents(next.room);
  expect(next.send).not.toHaveBeenCalled();
  sendIntent(next.room, { type: "playCard", instanceId: "card" });
  old.confirm(old.send.mock.calls[0]![1].receiptId);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(next.onDelay).toHaveBeenLastCalledWith(true);
  expect(old.onDelay).not.toHaveBeenCalledWith(true);
  next.receipts.clear();
  await vi.advanceTimersByTimeAsync(12_000);
  expect(next.onUnconfirmed).not.toHaveBeenCalled();
});

it("limits how long a missing receipt can leave the client waiting", async () => {
  const { room, onDelay, onUnconfirmed, receipts } = await createSession();
  sendIntent(room, { type: "playCard", instanceId: "card" });
  await vi.advanceTimersByTimeAsync(10_000);
  expect(onDelay).toHaveBeenLastCalledWith(false);
  expect(onUnconfirmed).toHaveBeenCalledOnce();
  receipts.stop();
  expect(onUnconfirmed).toHaveBeenCalledOnce();
});

it("keeps the existing payload and skips receipt warnings on older servers", async () => {
  const { room, send, onDelay, onUnconfirmed } = await createSession(false);
  sendIntent(room, { type: "playCard", instanceId: "card" });
  expect(send).toHaveBeenCalledWith("playCard", { instanceId: "card", rollbackRevision: 2 });
  await vi.advanceTimersByTimeAsync(12_000);
  expect(onDelay).not.toHaveBeenCalled();
  expect(onUnconfirmed).not.toHaveBeenCalled();
});
