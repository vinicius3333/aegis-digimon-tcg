import type { Seat } from "@aegis/shared/schema/enums";
import { ReplayAnalysisFailure } from "@aegis/shared/replays/analysis/ReplayAnalysisFailure";
import type { ReplayAnalysisResult } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { ReplayAnalysisStatus } from "@aegis/shared/replays/analysis/ReplayAnalysisStatus";
import { createCgroupCpuBusyCheck } from "#api/deckSimulation/createCgroupCpuBusyCheck";
import { MATCHUP_LIMITS } from "#api/deckSimulation/MATCHUP_LIMITS";
import { log, logDirectory as defaultLogDirectory, logError } from "#api/logger";
import { hasMemoryForAnalysis } from "#api/replays/analysis/hasMemoryForAnalysis";
import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";
import type { ReplayAnalysisProgress, ReplayAnalysisStore } from "#api/replays/analysis/ReplayAnalysisStore";
import type { ReplayAnalysisWorkerHandle } from "#api/replays/analysis/ReplayAnalysisWorkerHandle";
import type {
  ReplayAnalysisWorkerMessage,
  ReplayAnalysisWorkerRequest,
} from "#api/replays/analysis/ReplayAnalysisWorkerMessage";
import { spawnReplayAnalysisWorker } from "#api/replays/analysis/spawnReplayAnalysisWorker";

type StartParams = { replayId: string; matchLogId: string; seat: Seat };
type ReplayJob = StartParams & {
  queuedAt: number;
  result?: ReplayAnalysisResult;
  pending: number[];
  totalDecisions: number;
};
type WorkerSlot = {
  handle: ReplayAnalysisWorkerHandle;
  waiting: boolean;
  preparedReplayId?: string;
  hungTimer?: NodeJS.Timeout;
};

type Options = {
  store: Pick<ReplayAnalysisStore, "saveProgress" | "complete" | "fail">;
  isBlocked?: () => boolean;
  isHostBusy?: () => boolean;
  hasMemory?: () => boolean;
  spawnWorker?: () => ReplayAnalysisWorkerHandle;
  logDirectory?: string;
  now?: () => number;
};

function createHostBusyCheck(): () => boolean {
  return createCgroupCpuBusyCheck({
    spareCores: MATCHUP_LIMITS.spareCores,
    maxThrottledShare: MATCHUP_LIMITS.maxThrottledShare,
    minSampleWindowMs: MATCHUP_LIMITS.minCpuSampleWindowMs,
    maxSampleWindowMs: MATCHUP_LIMITS.maxCpuSampleWindowMs,
    hostLoadPerCore: MATCHUP_LIMITS.busyHostLoadPerCore,
  });
}

export class ReplayAnalyzer {
  readonly #jobs: ReplayJob[] = [];
  readonly #store: Options["store"];
  readonly #isBlocked: () => boolean;
  readonly #isHostBusy: () => boolean;
  readonly #hasMemory: () => boolean;
  readonly #spawnWorker: () => ReplayAnalysisWorkerHandle;
  readonly #logDirectory: string;
  readonly #now: () => number;
  #slot?: WorkerSlot;
  #retryTimer?: NodeJS.Timeout;
  #heartbeat?: NodeJS.Timeout;
  #writes: Promise<void> = Promise.resolve();

  constructor({
    store,
    isBlocked = () => false,
    isHostBusy = createHostBusyCheck(),
    hasMemory = hasMemoryForAnalysis,
    spawnWorker = spawnReplayAnalysisWorker,
    logDirectory = defaultLogDirectory,
    now = Date.now,
  }: Options) {
    this.#store = store;
    this.#isBlocked = isBlocked;
    this.#isHostBusy = isHostBusy;
    this.#hasMemory = hasMemory;
    this.#spawnWorker = spawnWorker;
    this.#logDirectory = logDirectory;
    this.#now = now;
  }

  get isFull(): boolean {
    return this.#jobs.length >= REPLAY_ANALYSIS_LIMITS.queuedReplays;
  }

  start({ replayId, matchLogId, seat }: StartParams): void {
    this.#jobs.push({ replayId, matchLogId, seat, queuedAt: this.#now(), pending: [], totalDecisions: 0 });
    this.#heartbeat ??= setInterval(
      () => this.#jobs.forEach((job) => this.#saveProgress(job)),
      REPLAY_ANALYSIS_LIMITS.heartbeatMs,
    ).unref();
    this.#pump();
  }

  pause(): void {
    if (this.#slot === undefined) {
      return;
    }
    this.#closeWorker();
    this.#retryLater();
  }

  async close(): Promise<void> {
    clearTimeout(this.#retryTimer);
    clearInterval(this.#heartbeat);
    this.#jobs.length = 0;
    this.#closeWorker();
    await this.#writes;
  }

  #pump(): void {
    const job = this.#jobs[0];
    if (job === undefined) {
      clearInterval(this.#heartbeat);
      this.#heartbeat = undefined;
      this.#closeWorker();
      return;
    }
    if (this.#slot?.waiting) {
      return;
    }
    if (job.result !== undefined && job.pending.length === 0) {
      this.#complete(job);
      return;
    }
    if (this.#now() - job.queuedAt >= REPLAY_ANALYSIS_LIMITS.maxReplayMs) {
      this.#giveUp(job);
      return;
    }
    if (this.#isBlocked() || this.#isHostBusy() || (this.#slot === undefined && !this.#hasMemory())) {
      this.#retryLater();
      return;
    }
    if (this.#slot === undefined) {
      this.#openWorker();
      return;
    }
    this.#request(this.#slot, this.#getNextRequest(this.#slot, job));
  }

  #getNextRequest(slot: WorkerSlot, job: ReplayJob): ReplayAnalysisWorkerRequest {
    const { replayId, matchLogId, seat } = job;
    if (slot.preparedReplayId !== replayId) {
      return { type: "prepare", replayId, matchLogId, seat, logDirectory: this.#logDirectory };
    }
    return { type: "rate", replayId, inputIndex: job.pending[0]! };
  }

  #retryLater(): void {
    clearTimeout(this.#retryTimer);
    this.#retryTimer = setTimeout(() => this.#pump(), REPLAY_ANALYSIS_LIMITS.busyRetryMs).unref();
  }

  #openWorker(): void {
    const slot: WorkerSlot = { handle: this.#spawnWorker(), waiting: false };
    this.#slot = slot;
    this.#expectReply(slot);
    slot.handle.onMessage((message) => this.#receive(slot, message));
    slot.handle.onExit(() => this.#loseWorker(slot, "exited"));
  }

  #request(slot: WorkerSlot, request: ReplayAnalysisWorkerRequest): void {
    this.#expectReply(slot);
    slot.handle.postMessage(request);
  }

  #expectReply(slot: WorkerSlot): void {
    slot.waiting = true;
    slot.hungTimer = setTimeout(() => this.#loseWorker(slot, "hung"), REPLAY_ANALYSIS_LIMITS.hungWorkerMs).unref();
  }

  #receive(slot: WorkerSlot, message: ReplayAnalysisWorkerMessage): void {
    if (this.#slot !== slot) {
      return;
    }
    clearTimeout(slot.hungTimer);
    slot.waiting = false;
    const job = this.#jobs[0];
    if (message.type !== "ready" && job?.replayId === message.replayId) {
      this.#apply(slot, job, message);
    }
    this.#pump();
  }

  #apply(slot: WorkerSlot, job: ReplayJob, message: Exclude<ReplayAnalysisWorkerMessage, { type: "ready" }>): void {
    if (message.type === "failed") {
      this.#skipOrFail(job, message.failure, message.error);
      return;
    }
    if (message.type === "prepared") {
      slot.preparedReplayId = job.replayId;
      if (job.result === undefined) {
        job.result = message.result;
        job.pending = message.ratable;
        job.totalDecisions = message.ratable.length;
      }
    } else {
      job.pending.shift();
      job.result!.decisions = job.result!.decisions.map((decision) =>
        decision.inputIndex === message.decision.inputIndex ? message.decision : decision,
      );
    }
    this.#saveProgress(job);
  }

  #loseWorker(slot: WorkerSlot, reason: "exited" | "hung"): void {
    if (this.#slot !== slot) {
      return;
    }
    this.#closeWorker();
    const job = this.#jobs[0];
    if (job !== undefined) {
      this.#skipOrFail(job, ReplayAnalysisFailure.INTERRUPTED.value, `worker ${reason}`);
    }
    this.#pump();
  }

  #skipOrFail(job: ReplayJob, failure: ReplayAnalysisFailure, error?: string): void {
    if (error !== undefined) {
      logError("[replay-analysis] worker failed", { replayId: job.replayId, inputIndex: job.pending[0], error });
    }
    if (job.pending.length > 0) {
      job.pending.shift();
      return;
    }
    this.#remove(job, failure);
    this.#write(() => this.#store.fail({ replayId: job.replayId, failure }));
  }

  #giveUp(job: ReplayJob): void {
    if (this.#getProgress(job).ratedDecisions > 0) {
      this.#complete(job);
      return;
    }
    const failure = ReplayAnalysisFailure.TIMED_OUT.value;
    this.#remove(job, failure);
    this.#write(() => this.#store.fail({ replayId: job.replayId, failure }));
    this.#pump();
  }

  #complete(job: ReplayJob): void {
    this.#remove(job, "completed");
    this.#write(() => this.#store.complete({ ...this.#getProgress(job), result: job.result! }));
    this.#pump();
  }

  #remove(job: ReplayJob, outcome: string): void {
    this.#jobs.splice(this.#jobs.indexOf(job), 1);
    const { ratedDecisions, totalDecisions } = this.#getProgress(job);
    log("replayAnalysis.finished", {
      replayId: job.replayId,
      outcome,
      ratedDecisions,
      totalDecisions,
      durationMs: this.#now() - job.queuedAt,
    });
  }

  #getProgress({ replayId, result, totalDecisions }: ReplayJob): ReplayAnalysisProgress {
    const ratedDecisions = result?.decisions.filter((decision) => decision.quality !== undefined).length ?? 0;
    return { replayId, ratedDecisions, totalDecisions };
  }

  #saveProgress(job: ReplayJob): void {
    const status = job.result === undefined ? ReplayAnalysisStatus.QUEUED.value : ReplayAnalysisStatus.RUNNING.value;
    this.#write(() => this.#store.saveProgress({ ...this.#getProgress(job), status }));
  }

  #write(save: () => Promise<void>): void {
    this.#writes = this.#writes
      .then(save)
      .catch((error: unknown) => logError("[replay-analysis] save failed", String(error)));
  }

  #closeWorker(): void {
    const slot = this.#slot;
    this.#slot = undefined;
    if (slot !== undefined) {
      clearTimeout(slot.hungTimer);
      slot.handle.terminate();
    }
  }
}
