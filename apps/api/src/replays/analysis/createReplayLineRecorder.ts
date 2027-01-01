import { gzipSync } from "node:zlib";
import type { SequencedServerEvent, ServerEvent } from "@aegis/shared/protocol/events";
import { REPLAY_FORMAT_VERSION, type MatchReplay, type ReplayFrame } from "@aegis/shared/replays";
import { MAX_REPLAY_LINE_LENGTH } from "@aegis/shared/replays/analysis/MAX_REPLAY_LINE_LENGTH";
import { encodeReplayFrames } from "@aegis/shared/replays/encodeReplayFrames";
import type { Seat } from "@aegis/shared/schema/enums";
import type { GameEngine } from "#api/engine/GameEngine";
import { recordingEvents, recordingState } from "#api/replays/recording";

type Params = { engine: GameEngine; seat: Seat };

const FRAME_MS = 1_000;

export function createReplayLineRecorder({ engine, seat }: Params) {
  const frames: ReplayFrame[] = [];
  const firstVersion = engine.state.stateVersion;
  let openEvents: SequencedServerEvent[] | undefined;
  let sequence = 0;

  function capture(events: SequencedServerEvent[]): void {
    engine.syncCounts();
    const state = recordingState(engine.state);
    state.stateVersion = firstVersion + frames.length;
    for (const player of state.players) {
      if (player.seat !== seat) {
        Object.assign(player, { hand: [] });
      }
    }
    frames.push({ atMs: frames.length * FRAME_MS, events: recordingEvents(events), state });
  }

  function onEvent(event: ServerEvent): void {
    if (openEvents === undefined) {
      const events: SequencedServerEvent[] = (openEvents = []);
      queueMicrotask(() => {
        openEvents = undefined;
        capture(events);
      });
    }
    openEvents.push({
      ...event,
      seq: ++sequence,
      batch: `line-${frames.length}`,
      stateVersion: firstVersion + frames.length - 1,
    });
  }

  function getFile(): string | undefined {
    const last = frames.at(-1)!;
    const replay = {
      format: "aegis-replay",
      version: REPLAY_FORMAT_VERSION,
      id: "",
      players: ["", ""],
      mode: "casual",
      startedAt: 0,
      finishedAt: last.atMs,
      winnerSeat: last.state.gameOver ? last.state.winnerSeat : -1,
      frameCount: frames.length,
      viewerSeat: seat,
      visibleHandSeats: [seat],
    } satisfies Omit<MatchReplay, "frames">;
    const file = gzipSync(JSON.stringify({ ...replay, frames: encodeReplayFrames(frames) })).toString("base64");
    return file.length > MAX_REPLAY_LINE_LENGTH ? undefined : file;
  }

  capture([]);
  return { onEvent, getFile };
}
