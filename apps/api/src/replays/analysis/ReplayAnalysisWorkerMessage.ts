import type { Seat } from "@aegis/shared/schema/enums";
import type { ReplayAnalysisDecision, ReplayAnalysisResult } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import type { ReplayAnalysisFailure } from "@aegis/shared/replays/analysis/ReplayAnalysisFailure";

export type ReplayAnalysisWorkerRequest =
  | { type: "prepare"; replayId: string; matchLogId: string; logDirectory: string; seat: Seat }
  | { type: "rate"; replayId: string; inputIndex: number };

export type ReplayAnalysisWorkerMessage =
  | { type: "ready" }
  | { type: "prepared"; replayId: string; result: ReplayAnalysisResult; ratable: number[] }
  | { type: "rated"; replayId: string; decision: ReplayAnalysisDecision }
  | { type: "failed"; replayId: string; failure: ReplayAnalysisFailure; error?: string };
