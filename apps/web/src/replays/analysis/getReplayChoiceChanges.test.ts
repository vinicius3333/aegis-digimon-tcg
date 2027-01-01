import { expect, it } from "vitest";
import type { ReplayDecisionOption, ReplayRolloutFacts } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { translator } from "@/i18n/translator";
import type { ReplayDecisionExplanation } from "@/replays/analysis/buildDecisionExplanation";
import { getReplayChoiceChanges } from "@/replays/analysis/getReplayChoiceChanges";

const FACTS: ReplayRolloutFacts = {
  ownSecurity: 2.5,
  opponentSecurity: 4,
  ownDigimon: 1,
  opponentDigimon: 2.3,
  ownHand: 7,
  memory: 2.7,
};
const t = translator("en");

type Params = Pick<ReplayDecisionExplanation, "factors"> & {
  reference: Partial<ReplayRolloutFacts>;
  referenceIsBest?: boolean;
};

function getChanges({ factors, reference, referenceIsBest = true }: Params) {
  const createOption = (facts: ReplayRolloutFacts): ReplayDecisionOption => ({ action: "endPhase", facts });
  const { gains, costs } = getReplayChoiceChanges({
    explanation: {
      factors,
      referenceIsBest,
      reference: createOption({ ...FACTS, ...reference }),
      chosen: createOption(FACTS),
    },
  });
  return { gains: gains.map((key) => t(key)), costs: costs.map((key) => t(key)) };
}

it("separates what the better option improves from what it makes worse", () => {
  const changes = getChanges({
    factors: [
      { factor: "board", difference: 1.2 },
      { factor: "attack", difference: 0.16 },
      { factor: "security", difference: -0.1 },
    ],
    reference: { ownDigimon: 2.3, opponentDigimon: 1.2, ownSecurity: 3.3, opponentSecurity: 5 },
  });

  expect(changes).toEqual({
    gains: [
      "More Digimon for you",
      "Fewer Digimon for the opponent",
      "Better chances to attack",
      "More security for you",
    ],
    costs: ["More security for the opponent"],
  });
});

it("turns the comparison around when the player made the best choice", () => {
  const changes = getChanges({
    factors: [{ factor: "security", difference: -0.8 }],
    reference: { ownSecurity: 1.5 },
    referenceIsBest: false,
  });

  expect(changes).toEqual({ gains: ["More security for you"], costs: [] });
});

it("names the board as a whole when the number of Digimon barely changes", () => {
  const changes = getChanges({ factors: [{ factor: "board", difference: 0.4 }], reference: { ownDigimon: 1.2 } });

  expect(changes).toEqual({ gains: ["A stronger board for you"], costs: [] });
});

it("leaves out small changes in security, hand and memory", () => {
  const changes = getChanges({
    factors: [
      { factor: "security", difference: 0.2 },
      { factor: "memory", difference: 0.1 },
    ],
    reference: { ownSecurity: 2.6, memory: 2.8 },
  });

  expect(changes).toEqual({ gains: [], costs: [] });
});
