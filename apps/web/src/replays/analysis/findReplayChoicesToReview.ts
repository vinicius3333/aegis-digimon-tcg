import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { ReplayDecisionQuality } from "@aegis/shared/replays/analysis/ReplayDecisionQuality";

type Params = { decisions: readonly ReplayDecisionPoint[] };

export function findReplayChoicesToReview({ decisions }: Params): ReplayDecisionPoint[] {
  return decisions.filter(
    ({ loss = 0, lossMargin = 0 }) => loss >= ReplayDecisionQuality.INACCURACY.minLoss && loss > lossMargin,
  );
}
