import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  "ALTER TABLE account_replays ADD COLUMN IF NOT EXISTS match_log_id text",
  `CREATE TABLE IF NOT EXISTS replay_analyses (
     replay_id uuid PRIMARY KEY REFERENCES account_replays(id) ON DELETE CASCADE,
     account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
     status text NOT NULL CHECK (status IN ('queued','running','completed','failed')),
     failure text,
     rated_decisions integer NOT NULL DEFAULT 0,
     total_decisions integer NOT NULL DEFAULT 0,
     result jsonb,
     requested_at bigint NOT NULL,
     updated_at bigint NOT NULL
   )`,
  "CREATE INDEX IF NOT EXISTS replay_analyses_account ON replay_analyses(account_id, requested_at)",
];

export const replayAnalyses: Migration = {
  id: "095-replay-analyses",
  lock: "LOCK TABLE account_replays IN ACCESS EXCLUSIVE MODE NOWAIT",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
