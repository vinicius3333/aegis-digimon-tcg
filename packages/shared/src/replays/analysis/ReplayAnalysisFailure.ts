export const ReplayAnalysisFailure = {
  RULES_CHANGED: { name: "RULES_CHANGED", value: "rulesChanged", canRetry: false },
  UNREADABLE: { name: "UNREADABLE", value: "unreadable", canRetry: false },
  INTERRUPTED: { name: "INTERRUPTED", value: "interrupted", canRetry: true },
  TIMED_OUT: { name: "TIMED_OUT", value: "timedOut", canRetry: true },
} as const;

export type ReplayAnalysisFailure = (typeof ReplayAnalysisFailure)[keyof typeof ReplayAnalysisFailure]["value"];
