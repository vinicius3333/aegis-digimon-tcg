import type { ReplayAnalysisFailure } from "#shared/replays/analysis/ReplayAnalysisFailure";
import type { ReplayAnalysisStatus } from "#shared/replays/analysis/ReplayAnalysisStatus";
import type { ReplayDecisionPoint } from "#shared/replays/analysis/ReplayDecisionPoint";

export type ReplayAnalysisDecision = Omit<ReplayDecisionPoint, "frameIndex"> & { stateVersion: number };

export interface ReplayAdvantagePoint {
  stateVersion: number;
  value: number;
}

export interface ReplayAnalysisResult {
  decisions: ReplayAnalysisDecision[];
  advantage: ReplayAdvantagePoint[];
}

export interface ReplayAnalysisReport {
  status: ReplayAnalysisStatus;
  ratedDecisions: number;
  totalDecisions: number;
  failure?: ReplayAnalysisFailure;
  result?: ReplayAnalysisResult;
}
