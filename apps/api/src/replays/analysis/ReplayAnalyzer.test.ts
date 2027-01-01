import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReplayAnalysisDecision, ReplayAnalysisResult } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";
import { ReplayAnalyzer } from "#api/replays/analysis/ReplayAnalyzer";
import type { ReplayAnalysisWorkerHandle } from "#api/replays/analysis/ReplayAnalysisWorkerHandle";
import type {
  ReplayAnalysisWorkerMessage,
  ReplayAnalysisWorkerRequest,
} from "#api/replays/analysis/ReplayAnalysisWorkerMessage";

const REPLAY = { replayId: "replay-1", matchLogId: "log-1", seat: 0 } as const;

function createDecision(inputIndex: number): ReplayAnalysisDecision {
  return { inputIndex, stateVersion: inputIndex, seat: 0, turn: 1, context: "main", options: [], chosen: [] };
}

function createResult(): ReplayAnalysisResult {
  return { decisions: [4, 7, 9].map(createDecision), advantage: [{ stateVersion: 1, value: 0.5 }] };
}

function createFakeWorker() {
  const posted: ReplayAnalysisWorkerRequest[] = [];
  let listener: (message: ReplayAnalysisWorkerMessage) => void = () => {};
  let exitListener: () => void = () => {};
  const terminate = vi.fn<() => void>();
  const handle: ReplayAnalysisWorkerHandle = {
    postMessage: (message) => posted.push(message),
    onMessage: (next) => {
      listener = next;
    },
    onExit: (next) => {
      exitListener = next;
    },
    terminate,
  };
  return {
    handle,
    posted,
    terminate,
    emit: (message: ReplayAnalysisWorkerMessage) => listener(message),
    exit: () => exitListener(),
    prepare: () => {
      listener({ type: "ready" });
      listener({ type: "prepared", replayId: REPLAY.replayId, result: createResult(), ratable: [4, 9] });
    },
    rate: (inputIndex: number) =>
      listener({
        type: "rated",
        replayId: REPLAY.replayId,
        decision: { ...createDecision(inputIndex), quality: "best" },
      }),
  };
}

function createAnalyzer() {
  const workers: ReturnType<typeof createFakeWorker>[] = [];
  const store = {
    saveProgress: vi.fn<ReplayAnalyzerStore["saveProgress"]>(async () => undefined),
    complete: vi.fn<ReplayAnalyzerStore["complete"]>(async () => undefined),
    fail: vi.fn<ReplayAnalyzerStore["fail"]>(async () => undefined),
  };
  const host = { blocked: false, busy: false, memory: true };
  const analyzer = new ReplayAnalyzer({
    store,
    isBlocked: () => host.blocked,
    isHostBusy: () => host.busy,
    hasMemory: () => host.memory,
    logDirectory: "/logs",
    spawnWorker: () => {
      const worker = createFakeWorker();
      workers.push(worker);
      return worker.handle;
    },
  });
  return { analyzer, workers, store, host };
}

type ReplayAnalyzerStore = ConstructorParameters<typeof ReplayAnalyzer>[0]["store"];

const flushWrites = () => vi.advanceTimersByTimeAsync(0);

describe("ReplayAnalyzer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rates each decision in turn, stores the result and frees the worker", async () => {
    const { analyzer, workers, store } = createAnalyzer();
    analyzer.start(REPLAY);
    const worker = workers[0]!;
    worker.prepare();
    worker.rate(4);
    worker.rate(9);
    await flushWrites();

    expect(worker.posted).toEqual([
      { type: "prepare", ...REPLAY, logDirectory: "/logs" },
      { type: "rate", replayId: "replay-1", inputIndex: 4 },
      { type: "rate", replayId: "replay-1", inputIndex: 9 },
    ]);
    expect(store.complete).toHaveBeenCalledTimes(1);
    const saved = store.complete.mock.calls[0]![0];
    expect(saved).toMatchObject({ replayId: "replay-1", ratedDecisions: 2, totalDecisions: 2 });
    expect(saved.result.decisions.map((decision) => decision.quality)).toEqual(["best", undefined, "best"]);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it("resumes with the remaining decisions after it gave the worker up", () => {
    const { analyzer, workers, host } = createAnalyzer();
    analyzer.start(REPLAY);
    workers[0]!.prepare();
    workers[0]!.rate(4);

    host.blocked = true;
    analyzer.pause();
    vi.advanceTimersByTime(REPLAY_ANALYSIS_LIMITS.busyRetryMs * 3);
    expect(workers[0]!.terminate).toHaveBeenCalledTimes(1);
    expect(workers).toHaveLength(1);

    host.blocked = false;
    vi.advanceTimersByTime(REPLAY_ANALYSIS_LIMITS.busyRetryMs);
    workers[1]!.prepare();
    expect(workers[1]!.posted.at(-1)).toEqual({ type: "rate", replayId: "replay-1", inputIndex: 9 });
  });

  it("waits for spare CPU between decisions and for memory before it opens a worker", () => {
    const { analyzer, workers, host } = createAnalyzer();
    host.memory = false;
    analyzer.start(REPLAY);
    expect(workers).toHaveLength(0);

    host.memory = true;
    vi.advanceTimersByTime(REPLAY_ANALYSIS_LIMITS.busyRetryMs);
    host.busy = true;
    workers[0]!.emit({ type: "ready" });
    expect(workers[0]!.posted).toEqual([]);

    host.busy = false;
    vi.advanceTimersByTime(REPLAY_ANALYSIS_LIMITS.busyRetryMs);
    expect(workers[0]!.posted).toHaveLength(1);
  });

  it("fails the replay when the match no longer replays under the current rules", async () => {
    const { analyzer, workers, store } = createAnalyzer();
    analyzer.start(REPLAY);
    workers[0]!.emit({ type: "ready" });
    workers[0]!.emit({ type: "failed", replayId: "replay-1", failure: "rulesChanged" });
    await flushWrites();

    expect(store.fail).toHaveBeenCalledWith({ replayId: "replay-1", failure: "rulesChanged" });
    expect(store.complete).not.toHaveBeenCalled();
  });

  it("skips a decision that crashed the worker and keeps the others", async () => {
    const { analyzer, workers, store } = createAnalyzer();
    analyzer.start(REPLAY);
    workers[0]!.prepare();
    workers[0]!.exit();
    workers[1]!.prepare();
    workers[1]!.rate(9);
    await flushWrites();

    expect(store.complete.mock.calls[0]![0]).toMatchObject({ ratedDecisions: 1, totalDecisions: 2 });
  });

  it("keeps a partial result when the time limit ends the wait", async () => {
    const { analyzer, workers, store, host } = createAnalyzer();
    analyzer.start(REPLAY);
    workers[0]!.prepare();
    host.busy = true;
    workers[0]!.rate(4);
    await vi.advanceTimersByTimeAsync(REPLAY_ANALYSIS_LIMITS.maxReplayMs + REPLAY_ANALYSIS_LIMITS.busyRetryMs);

    expect(store.complete.mock.calls[0]![0]).toMatchObject({ ratedDecisions: 1, totalDecisions: 2 });
    expect(store.fail).not.toHaveBeenCalled();
  });

  it("keeps waiting replays fresh in the store and refuses more than the queue holds", async () => {
    const { analyzer, store, host } = createAnalyzer();
    host.busy = true;
    for (let index = 0; index < REPLAY_ANALYSIS_LIMITS.queuedReplays; index++) {
      analyzer.start({ ...REPLAY, replayId: `replay-${index}` });
    }
    await vi.advanceTimersByTimeAsync(REPLAY_ANALYSIS_LIMITS.heartbeatMs);

    expect(analyzer.isFull).toBe(true);
    expect(store.saveProgress).toHaveBeenCalledTimes(REPLAY_ANALYSIS_LIMITS.queuedReplays);
    expect(store.saveProgress.mock.calls[0]![0]).toMatchObject({ status: "queued", ratedDecisions: 0 });
  });
});
