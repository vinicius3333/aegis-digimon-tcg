import type {
  ReplayAnalysisWorkerMessage,
  ReplayAnalysisWorkerRequest,
} from "#api/replays/analysis/ReplayAnalysisWorkerMessage";

export type ReplayAnalysisWorkerHandle = {
  postMessage: (request: ReplayAnalysisWorkerRequest) => void;
  onMessage: (listener: (message: ReplayAnalysisWorkerMessage) => void) => void;
  onExit: (listener: () => void) => void;
  terminate: () => void;
};
