import type { FeedbackStore } from "#api/bugs/FeedbackStore";
import { createForumReplayCache } from "#api/bugs/createForumReplayCache";
import type { ReportPlayback } from "#api/bugs/ReportPlayback";
import type { ReplayRecord } from "#api/replays/inputs/types";

type Params = {
  store: Pick<FeedbackStore, "replay" | "playback" | "savePlayback">;
  render: (record: ReplayRecord) => Promise<ReportPlayback>;
};

export function createReportPlaybackLoader({ store, render }: Params): (id: number) => Promise<Uint8Array | undefined> {
  const renderOnce = createForumReplayCache(async (record, id) => {
    const { file, matchesRecording } = await render(record);
    if (matchesRecording) {
      await store.savePlayback(id, file).catch((failure: unknown) => {
        console.error("[bug-reports] could not store replay playback", id, failure);
      });
    }
    return file;
  });
  return async (id) => {
    const stored = await store.playback(id);
    if (stored) {
      return stored;
    }
    const record = await store.replay(id);
    return record ? renderOnce(id, record) : undefined;
  };
}
