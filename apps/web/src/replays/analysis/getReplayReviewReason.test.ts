import { expect, it } from "vitest";
import type { ReplayDecisionOption, ReplayRolloutFacts } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import type { ReplayEvaluationFactor } from "@aegis/shared/replays/analysis/ReplayEvaluationFactor";
import { translator } from "@/i18n/translator";
import { getReplayReviewReason } from "@/replays/analysis/getReplayReviewReason";

const FACTS: ReplayRolloutFacts = {
  ownSecurity: 3,
  opponentSecurity: 3,
  ownDigimon: 1,
  opponentDigimon: 2,
  ownHand: 4,
  memory: 0,
};

function getReason({ factor, better }: { factor: ReplayEvaluationFactor; better: Partial<ReplayRolloutFacts> }) {
  const createOption = (facts: ReplayRolloutFacts): ReplayDecisionOption => ({ action: "endPhase", facts });
  return getReplayReviewReason({
    factor,
    better: createOption({ ...FACTS, ...better }),
    chosen: createOption(FACTS),
    t: translator("en"),
  });
}

it("says who gains and who loses without numbers", () => {
  expect(getReason({ factor: "board", better: { ownDigimon: 2.3, opponentDigimon: 1.2 } })).toBe(
    "On average, your next turn starts with more Digimon for you and fewer for the opponent.",
  );
});

it("leaves out a side that barely changes", () => {
  expect(getReason({ factor: "board", better: { ownDigimon: 1.9, opponentDigimon: 1.9 } })).toBe(
    "On average, your next turn starts with more Digimon for you.",
  );
  expect(getReason({ factor: "security", better: { opponentSecurity: 2 } })).toBe(
    "On average, your next turn starts with less security for the opponent.",
  );
});

it("does not present a lower count as the gain", () => {
  expect(getReason({ factor: "board", better: { ownDigimon: 0, opponentDigimon: 3 } })).toBe(
    "Board: the bot expects a better position.",
  );
});
