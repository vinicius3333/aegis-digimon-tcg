export const ReplayAnalysisStatus = {
  UNAVAILABLE: { name: "UNAVAILABLE", value: "unavailable", isActive: false },
  AVAILABLE: { name: "AVAILABLE", value: "available", isActive: false },
  QUEUED: { name: "QUEUED", value: "queued", isActive: true },
  RUNNING: { name: "RUNNING", value: "running", isActive: true },
  COMPLETED: { name: "COMPLETED", value: "completed", isActive: false },
  FAILED: { name: "FAILED", value: "failed", isActive: false },
} as const;

export type ReplayAnalysisStatus = (typeof ReplayAnalysisStatus)[keyof typeof ReplayAnalysisStatus]["value"];
