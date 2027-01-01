import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";

type Params = { limitBytes?: number; usedBytes?: number };

export function hasMemoryForAnalysis({
  limitBytes = process.constrainedMemory(),
  usedBytes = process.memoryUsage.rss(),
}: Params = {}): boolean {
  if (limitBytes === 0) {
    return true;
  }
  return limitBytes - usedBytes >= REPLAY_ANALYSIS_LIMITS.minFreeMemoryMb * 1024 * 1024;
}
