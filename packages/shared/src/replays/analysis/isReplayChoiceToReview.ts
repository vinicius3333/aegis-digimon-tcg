import type { ReplayDecisionPoint } from "#shared/replays/analysis/ReplayDecisionPoint";
import { ReplayDecisionQuality } from "#shared/replays/analysis/ReplayDecisionQuality";

export function isReplayChoiceToReview({
  loss = 0,
  lossMargin = 0,
}: Pick<ReplayDecisionPoint, "loss" | "lossMargin">): boolean {
  return loss >= ReplayDecisionQuality.INACCURACY.minLoss && loss > lossMargin;
}
