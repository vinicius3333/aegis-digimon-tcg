import { Worker } from "node:worker_threads";
import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";
import type { ReplayAnalysisWorkerHandle } from "#api/replays/analysis/ReplayAnalysisWorkerHandle";
import type { ReplayAnalysisWorkerMessage } from "#api/replays/analysis/ReplayAnalysisWorkerMessage";

export function spawnReplayAnalysisWorker(): ReplayAnalysisWorkerHandle {
  const worker = new Worker(
    new URL(
      import.meta.url.endsWith(".ts") ? "./replayAnalysisWorker.ts" : "./replayAnalysisWorker.js",
      import.meta.url,
    ),
    { resourceLimits: { maxOldGenerationSizeMb: REPLAY_ANALYSIS_LIMITS.workerHeapMb } },
  );
  worker.unref();
  return {
    postMessage: (request) => worker.postMessage(request),
    onMessage: (listener) => worker.on("message", (message: ReplayAnalysisWorkerMessage) => listener(message)),
    onExit: (listener) => {
      worker.on("exit", listener);
      worker.on("error", listener);
    },
    terminate: () => void worker.terminate(),
  };
}
