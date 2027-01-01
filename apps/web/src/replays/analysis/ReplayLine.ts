import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";

export type ReplayLine = { replay: MatchReplay; decision: ReplayDecisionPoint };
