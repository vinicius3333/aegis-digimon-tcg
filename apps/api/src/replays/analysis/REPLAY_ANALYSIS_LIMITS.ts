export const REPLAY_ANALYSIS_LIMITS = {
  candidateLimit: 6,
  maxDecisionMs: 60_000,
  workerHeapMb: 384,
  minFreeMemoryMb: 550,
  queuedReplays: 3,
  busyRetryMs: 1_000,
  hungWorkerMs: 240_000,
  heartbeatMs: 30_000,
  staleMs: 120_000,
  maxReplayMs: 30 * 60_000,
  activeReplaysPerAccount: 1,
  dailyReplaysPerAccount: 10,
} as const;
