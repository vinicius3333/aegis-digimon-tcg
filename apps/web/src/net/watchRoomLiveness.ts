import { CloseCode, type Room } from "@colyseus/sdk";

const PROBE_INTERVAL_MS = 2_000;
const SILENCE_LIMIT_MS = 8_000;
const SLOW_REPLY_MS = 6_000;
const STALLED_CHECK_GAP_MS = PROBE_INTERVAL_MS * 2;
const RECENT_REPLY_COUNT = 5;

const isHidden = () => typeof document !== "undefined" && document.hidden;

export type RoomLivenessSummary = {
  pingCount: number;
  medianMs: number;
  p95Ms: number;
  maxMs: number;
  slowReplyCount: number;
  closedSilentMs?: number;
};

type WatchRoomLivenessParams = {
  room: Room;
  report?: (summary: RoomLivenessSummary) => void;
  onUnstable?: (unstable: boolean) => void;
  onLatency?: (latencyMs: number) => void;
};

function percentile(sorted: readonly number[], fraction: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))] ?? 0;
}

export function watchRoomLiveness({ room, report, onLatency, onUnstable }: WatchRoomLivenessParams): () => void {
  let probeSentAt: number | undefined;
  let lastCheckAt = Date.now();
  let stopped = false;
  const replyMs: number[] = [];
  const recentReplyMs: number[] = [];

  const publishLatency = (now: number) => {
    if (!onLatency) return;
    const pendingMs = probeSentAt === undefined ? 0 : now - probeSentAt;
    const recentMedian = recentReplyMs.length
      ? percentile(
          [...recentReplyMs].sort((a, b) => a - b),
          0.5,
        )
      : 0;
    const latencyMs = Math.max(recentMedian, pendingMs);
    if (latencyMs > 0) onLatency(latencyMs);
  };

  const probe = () => {
    const sentAt = Date.now();
    probeSentAt = sentAt;
    room.ping(() => {
      if (stopped || probeSentAt !== sentAt) {
        return;
      }
      onUnstable?.(false);
      probeSentAt = undefined;
      const now = Date.now();
      replyMs.push(now - sentAt);
      recentReplyMs.push(now - sentAt);
      if (recentReplyMs.length > RECENT_REPLY_COUNT) recentReplyMs.shift();
      publishLatency(now);
    });
  };

  const check = () => {
    const now = Date.now();
    const checksWereStalled = now - lastCheckAt > STALLED_CHECK_GAP_MS;
    lastCheckAt = now;
    if (isHidden()) {
      probeSentAt = undefined;
      return;
    }
    if (probeSentAt === undefined || checksWereStalled) {
      probe();
      return;
    }
    const silenceMs = now - probeSentAt;
    if (silenceMs < SILENCE_LIMIT_MS) {
      onUnstable?.(true);
      publishLatency(now);
      return;
    }
    stop(silenceMs);
    room.connection.close(CloseCode.MAY_TRY_RECONNECT);
  };

  const probeWhenVisible = () => {
    if (!isHidden()) probe();
  };

  const interval = setInterval(check, PROBE_INTERVAL_MS);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", probeWhenVisible);
  if (typeof window !== "undefined") window.addEventListener("online", probeWhenVisible);

  function stop(closedSilentMs?: number) {
    if (stopped) return;
    stopped = true;
    onUnstable?.(false);
    clearInterval(interval);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", probeWhenVisible);
    if (typeof window !== "undefined") window.removeEventListener("online", probeWhenVisible);
    if (!report || (replyMs.length === 0 && closedSilentMs === undefined)) return;
    const sorted = [...replyMs].sort((a, b) => a - b);
    report({
      pingCount: sorted.length,
      medianMs: percentile(sorted, 0.5),
      p95Ms: percentile(sorted, 0.95),
      maxMs: sorted.at(-1) ?? 0,
      slowReplyCount: sorted.filter((ms) => ms >= SLOW_REPLY_MS).length,
      ...(closedSilentMs !== undefined && { closedSilentMs }),
    });
  }

  return () => stop();
}
