import { isReplayChoiceToReview } from "@aegis/shared/replays/analysis/isReplayChoiceToReview";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";

type Params = { decisions: readonly ReplayDecisionPoint[] };

export function findReplayChoicesToReview({ decisions }: Params): ReplayDecisionPoint[] {
  return decisions.filter(isReplayChoiceToReview);
}
