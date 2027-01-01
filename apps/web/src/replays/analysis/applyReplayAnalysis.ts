import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayAnalysisResult } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";

type Params = { replay: MatchReplay; result: ReplayAnalysisResult };

export function applyReplayAnalysis({ replay, result }: Params): MatchReplay {
  const versions = replay.frames.map((frame) => frame.state.stateVersion);
  return {
    ...replay,
    decisions: result.decisions.map(({ stateVersion, ...decision }) => ({
      ...decision,
      frameIndex: Math.max(0, versions.filter((version) => version <= stateVersion).length - 1),
    })),
    advantage: versions.map(
      (version) =>
        result.advantage.filter((point) => point.stateVersion <= version).at(-1)?.value ??
        result.advantage[0]?.value ??
        0.5,
    ),
  };
}
