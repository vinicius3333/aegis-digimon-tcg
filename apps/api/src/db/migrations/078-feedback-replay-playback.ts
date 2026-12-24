import type { Migration } from "#api/db/migrator";

export const feedbackReplayPlayback: Migration = {
  id: "078-feedback-replay-playback",
  up: "ALTER TABLE feedback_report_replays ADD COLUMN IF NOT EXISTS playback bytea",
};
