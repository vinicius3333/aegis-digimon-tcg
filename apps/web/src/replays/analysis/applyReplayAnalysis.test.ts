import { expect, it } from "vitest";
import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayAnalysisDecision } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { applyReplayAnalysis } from "@/replays/analysis/applyReplayAnalysis";

const createReplay = (versions: readonly number[]) =>
  ({ id: "match", frames: versions.map((stateVersion) => ({ state: { stateVersion } })) }) as unknown as MatchReplay;

const createDecision = (stateVersion: number): ReplayAnalysisDecision => ({
  stateVersion,
  inputIndex: stateVersion,
  seat: 0,
  turn: 1,
  context: "main",
  options: [],
  chosen: [],
});

it("places server ratings on the frame that was on screen, even when the replay skipped a version", () => {
  const analyzed = applyReplayAnalysis({
    replay: createReplay([3, 5, 9]),
    result: {
      decisions: [1, 3, 7, 20].map(createDecision),
      advantage: [
        { stateVersion: 3, value: 0.4 },
        { stateVersion: 8, value: 0.7 },
      ],
    },
  });

  expect(analyzed.decisions!.map((decision) => decision.frameIndex)).toEqual([0, 0, 1, 2]);
  expect(analyzed.decisions![0]).not.toHaveProperty("stateVersion");
  expect(analyzed.advantage).toEqual([0.4, 0.4, 0.7]);
});
