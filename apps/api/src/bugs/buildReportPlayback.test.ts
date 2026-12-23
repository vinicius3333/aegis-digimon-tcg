import { gunzipSync } from "node:zlib";
import type { MatchReplay } from "@aegis/shared/replays";
import { decodeReplayFrames } from "@aegis/shared/replays/decodeReplayFrames";
import { expect, it } from "vitest";
import { buildReportPlayback } from "#api/bugs/buildReportPlayback";
import { extractReplay } from "#api/replays/inputs/extract";
import { recordRoomMatch } from "#api/replays/inputs/roomMatch.fixture";
import type { ReplayRecord } from "#api/replays/inputs/types";

const read = (file: Uint8Array) => JSON.parse(gunzipSync(file).toString("utf8")) as MatchReplay;

it("stops the playback where the current rules no longer match the recording", async () => {
  const recorded = await recordRoomMatch({ seed: 20261222, turnLimit: 4 });
  const record = JSON.parse(JSON.stringify(extractReplay(recorded.lines, recorded.matchId))) as ReplayRecord;
  const complete = await buildReportPlayback({ record });
  const changedAt = Math.floor(record.inputs.length / 2);
  const changed = structuredClone(record);
  for (const input of changed.inputs.slice(changedAt)) {
    input.stateVersion += 1;
  }

  const cut = await buildReportPlayback({ record: changed });

  expect(complete.matchesRecording).toBe(true);
  expect(cut.matchesRecording).toBe(false);
  const completeReplay = read(complete.file);
  const cutReplay = read(cut.file);
  expect(completeReplay.stoppedAtRulesChange).toBeUndefined();
  expect(cutReplay.stoppedAtRulesChange).toBe(true);
  expect(cutReplay.frames.length).toBeGreaterThan(1);
  expect(cutReplay.frames.length).toBeLessThan(completeReplay.frames.length);
  expect(decodeReplayFrames(cutReplay.frames).at(-1)!.state.gameOver).toBe(true);
  expect(decodeReplayFrames(cutReplay.frames).at(-2)!.state.stateVersion).toBeLessThanOrEqual(
    record.inputs[changedAt - 1]!.stateVersion,
  );
  expect(
    decodeReplayFrames(cutReplay.frames)
      .slice(0, -1)
      .map((frame) => frame.events),
  ).toEqual(
    decodeReplayFrames(completeReplay.frames)
      .slice(0, cutReplay.frames.length - 1)
      .map((frame) => frame.events),
  );
}, 180_000);
