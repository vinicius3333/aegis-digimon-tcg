import { expect, it } from "vitest";
import type { ReplayDecisionOption, ReplayRolloutFacts } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { translator } from "@/i18n/translator";
import { getReplayFactorLine } from "@/replays/analysis/getReplayFactorLine";

const t = translator("en");

function createOption(facts: Partial<ReplayRolloutFacts>): ReplayDecisionOption {
  return {
    action: "endPhase",
    facts: {
      ownSecurity: 5,
      opponentSecurity: 5,
      ownDigimon: 1,
      opponentDigimon: 1,
      ownHand: 4,
      memory: 0,
      ...facts,
    },
  };
}

it("states only the count that differs", () => {
  const line = getReplayFactorLine({
    entry: { factor: "board", difference: 0.4 },
    reference: createOption({ ownDigimon: 3 }),
    chosen: createOption({}),
    locale: "en",
    t,
  });

  expect(line).toBe("Digimon on the board: you 3 instead of 1.");
});

it("states both counts when both differ", () => {
  const line = getReplayFactorLine({
    entry: { factor: "security", difference: 0.4 },
    reference: createOption({ opponentSecurity: 3.5 }),
    chosen: createOption({ ownSecurity: 4 }),
    locale: "en",
    t,
  });

  expect(line).toBe("Security: you 5 instead of 4; the opponent 3.5 instead of 5.");
});

it("names the opponent alone and writes decimals for the language", () => {
  const line = getReplayFactorLine({
    entry: { factor: "security", difference: 0.4 },
    reference: createOption({ opponentSecurity: 3.5 }),
    chosen: createOption({}),
    locale: "de",
    t,
  });

  expect(line).toBe("Security: the opponent 3,5 instead of 5.");
});

it("names the factor when the counts are the same", () => {
  const line = getReplayFactorLine({
    entry: { factor: "board", difference: 0.4 },
    reference: createOption({ ownHand: 6 }),
    chosen: createOption({}),
    locale: "en",
    t,
  });

  expect(line).toBe("Board scores higher in the bot's estimate.");
});
