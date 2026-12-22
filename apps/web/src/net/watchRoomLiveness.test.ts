import { CloseCode } from "@colyseus/sdk";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AegisRoom } from "@/net/client";
import { watchRoomLiveness, type RoomLivenessSummary } from "@/net/watchRoomLiveness";

function createRoom({ answersPings }: { answersPings: boolean }) {
  const close = vi.fn<(code?: number) => void>();
  const ping = vi.fn<(callback: (latencyMs: number) => void) => void>((callback) => {
    if (answersPings) queueMicrotask(() => callback(20));
  });
  const room = { ping, connection: { close } } as unknown as AegisRoom;
  return { room, ping, close };
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
});

afterEach(() => {
  vi.useRealTimers();
});

it("closes a silent connection for reconnection within ten seconds and reports the silence", async () => {
  const { room, close } = createRoom({ answersPings: false });
  const report = vi.fn<(summary: RoomLivenessSummary) => void>();
  const stop = watchRoomLiveness({ room, report });
  await vi.advanceTimersByTimeAsync(8_000);
  expect(close).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(close).toHaveBeenCalledWith(CloseCode.MAY_TRY_RECONNECT);
  stop();
  expect(report).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledWith(expect.objectContaining({ pingCount: 0, closedSilentMs: 8_000 }));
});

it("keeps a slow but answering connection open and reports its reply times once", async () => {
  const replyDelays = [100, 200, 7_000, 300];
  const close = vi.fn<(code?: number) => void>();
  const ping = vi.fn<(callback: (latencyMs: number) => void) => void>((callback) => {
    const delay = replyDelays.shift();
    if (delay !== undefined) setTimeout(() => callback(delay), delay);
  });
  const room = { ping, connection: { close } } as unknown as AegisRoom;
  const report = vi.fn<(summary: RoomLivenessSummary) => void>();
  const stop = watchRoomLiveness({ room, report });
  await vi.advanceTimersByTimeAsync(20_000);
  expect(close).not.toHaveBeenCalled();
  stop();
  stop();
  expect(report).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledWith({ pingCount: 4, medianMs: 300, p95Ms: 7_000, maxMs: 7_000, slowReplyCount: 1 });
});

it("keeps a connection open while the server answers pings", async () => {
  const { room, ping, close } = createRoom({ answersPings: true });
  const stop = watchRoomLiveness({ room });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(close).not.toHaveBeenCalled();
  expect(ping.mock.calls.length).toBeGreaterThanOrEqual(15);
  stop();
});

it("probes again instead of closing when the page's timers were frozen", async () => {
  const { room, ping, close } = createRoom({ answersPings: false });
  const stop = watchRoomLiveness({ room });
  await vi.advanceTimersByTimeAsync(2_000);
  expect(ping).toHaveBeenCalledTimes(1);
  vi.setSystemTime(Date.now() + 30_000);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(close).not.toHaveBeenCalled();
  expect(ping).toHaveBeenCalledTimes(2);
  stop();
});

it("reports the median of recent replies and raises it while a reply is overdue", async () => {
  const replyDelays = [100, 120, 900, 110];
  const close = vi.fn<(code?: number) => void>();
  const ping = vi.fn<(callback: (latencyMs: number) => void) => void>((callback) => {
    const delay = replyDelays.shift();
    if (delay !== undefined) setTimeout(() => callback(delay), delay);
  });
  const room = { ping, connection: { close } } as unknown as AegisRoom;
  const latencies: number[] = [];
  const stop = watchRoomLiveness({ room, onLatency: (latencyMs) => latencies.push(latencyMs) });
  await vi.advanceTimersByTimeAsync(9_000);
  expect(latencies.slice(0, 4)).toEqual([100, 120, 120, 120]);
  await vi.advanceTimersByTimeAsync(4_000);
  expect(latencies.at(-1)).toBeGreaterThanOrEqual(2_000);
  stop();
});

it("warns for an overdue ping and clears the warning as soon as the reply arrives", async () => {
  const { room, ping, close } = createRoom({ answersPings: false });
  const onUnstable = vi.fn<(unstable: boolean) => void>();
  const stop = watchRoomLiveness({ room, onUnstable });
  await vi.advanceTimersByTimeAsync(2_000);
  expect(onUnstable).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(onUnstable).toHaveBeenLastCalledWith(true);
  ping.mock.calls[0]![0](2_000);
  expect(onUnstable).toHaveBeenLastCalledWith(false);
  expect(close).not.toHaveBeenCalled();
  stop();
});
