import { expect, it } from "vitest";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import type { ReplayDecisionQuality } from "@aegis/shared/replays/analysis/ReplayDecisionQuality";
import { findReplayChoicesToReview } from "@/replays/analysis/findReplayChoicesToReview";

type Params = { inputIndex: number; quality?: ReplayDecisionQuality; loss?: number; lossMargin?: number };

function createDecision(params: Params): ReplayDecisionPoint {
  return { frameIndex: 0, seat: 0, turn: 1, context: "main", options: [], chosen: [0], ...params };
}

it("keeps confirmed mistakes and likely losses, and drops the ones the margin can explain", () => {
  const decisions = [
    createDecision({ inputIndex: 1 }),
    createDecision({ inputIndex: 2, quality: "best", loss: 0 }),
    createDecision({ inputIndex: 3, quality: "good", loss: 0.05, lossMargin: 0.02 }),
    createDecision({ inputIndex: 4, quality: "uncertain", loss: 0.07, lossMargin: 0.06 }),
    createDecision({ inputIndex: 5, quality: "uncertain", loss: 0.13, lossMargin: 0.06 }),
    createDecision({ inputIndex: 6, quality: "uncertain", loss: 0.15, lossMargin: 0.2 }),
    createDecision({ inputIndex: 7, quality: "blunder", loss: 0.42, lossMargin: 0.09 }),
  ];

  expect(findReplayChoicesToReview({ decisions }).map(({ inputIndex }) => inputIndex)).toEqual([5, 7]);
});
