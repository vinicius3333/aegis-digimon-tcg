import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import type { GameState } from "@aegis/shared/schema/GameState";
import type { ReplayLine } from "@/replays/analysis/ReplayLine";
import { readReplay, replayBlob } from "@/replays/files";

type Params = { replay: MatchReplay; decision: ReplayDecisionPoint };

export async function openReplayLine({ replay, decision }: Params): Promise<ReplayLine> {
  const line = await readReplay(replayBlob({ data: decision.bestLine ?? "" }), { allowsUnfinished: true });
  const recorded = replay.frames[decision.frameIndex]!.state.players;
  const withIdentities = (state: GameState) =>
    ({
      ...state,
      players: Array.from(state.players, (player, seat) => {
        const { displayName, avatarId, avatarUrl, equippedRankedTier, botPersonaId } = recorded[seat]!;
        return { ...player, displayName, avatarId, avatarUrl, equippedRankedTier, botPersonaId };
      }),
    }) as unknown as GameState;
  const { id, players, mode, startedAt, finishedAt } = replay;
  return {
    decision,
    replay: {
      ...line,
      id,
      players,
      mode,
      startedAt,
      finishedAt,
      frames: line.frames.map((frame) => ({ ...frame, state: withIdentities(frame.state) })),
    },
  };
}
