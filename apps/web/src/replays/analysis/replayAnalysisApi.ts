import type { ReplayAnalysisReport } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { request } from "@/account/client";

const analysisPath = (matchId: string) => `/replays/analysis/${encodeURIComponent(matchId)}`;

export const replayAnalysisApi = {
  get: (matchId: string) => request<ReplayAnalysisReport>(analysisPath(matchId)),
  start: (matchId: string) => request<ReplayAnalysisReport>(analysisPath(matchId), { method: "POST" }),
};
