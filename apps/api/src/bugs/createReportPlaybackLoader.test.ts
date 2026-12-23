import { afterEach, describe, expect, it, vi } from "vitest";
import { createReportPlaybackLoader } from "#api/bugs/createReportPlaybackLoader";
import type { ReportPlayback } from "#api/bugs/ReportPlayback";
import type { ReplayRecord } from "#api/replays/inputs/types";

const record = { matchId: "m" } as ReplayRecord;
const file = new Uint8Array([1, 2, 3]);

afterEach(() => vi.restoreAllMocks());

function setup({ matchesRecording = true, hasRecord = true } = {}) {
  const saved = new Map<number, Buffer>();
  const store = {
    replay: async () => (hasRecord ? record : undefined),
    playback: async (id: number) => saved.get(id),
    savePlayback: vi.fn<(id: number, playback: Uint8Array) => Promise<void>>(async (id, playback) => {
      saved.set(id, Buffer.from(playback));
    }),
  };
  const render = vi.fn<(record: ReplayRecord) => Promise<ReportPlayback>>(async () => ({ file, matchesRecording }));
  return { store, render };
}

describe("createReportPlaybackLoader", () => {
  it("keeps serving the stored playback after a release changes the rules", async () => {
    const { store, render } = setup();
    await createReportPlaybackLoader({ store, render })(7);
    const nextRelease = vi.fn<(record: ReplayRecord) => Promise<ReportPlayback>>();

    const served = await createReportPlaybackLoader({ store, render: nextRelease })(7);

    expect(new Uint8Array(served!)).toEqual(file);
    expect(render).toHaveBeenCalledTimes(1);
    expect(nextRelease).not.toHaveBeenCalled();
  });

  it("serves a playback that differs from the recording without storing it", async () => {
    const { store, render } = setup({ matchesRecording: false });
    expect(await createReportPlaybackLoader({ store, render })(7)).toEqual(file);
    expect(store.savePlayback).not.toHaveBeenCalled();
  });

  it("still serves the playback when storing it fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { store, render } = setup();
    store.savePlayback.mockRejectedValueOnce(new Error("database down"));
    expect(await createReportPlaybackLoader({ store, render })(7)).toEqual(file);
  });

  it("renders nothing for a report without a recording", async () => {
    const { store, render } = setup({ hasRecord: false });
    expect(await createReportPlaybackLoader({ store, render })(7)).toBeUndefined();
    expect(render).not.toHaveBeenCalled();
  });
});
