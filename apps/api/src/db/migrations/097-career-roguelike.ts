import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  `CREATE TABLE career_roguelike_runs (
    id uuid PRIMARY KEY,
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    status text NOT NULL,
    wins integer NOT NULL DEFAULT 0,
    hearts integer NOT NULL,
    full_games integer NOT NULL DEFAULT 0,
    perks jsonb NOT NULL DEFAULT '[]'::jsonb,
    perk_offer jsonb NOT NULL DEFAULT '[]'::jsonb,
    last_match jsonb,
    created_at bigint NOT NULL,
    claimed_at bigint
  )`,
  "CREATE UNIQUE INDEX career_roguelike_runs_open_idx ON career_roguelike_runs (account_id) WHERE claimed_at IS NULL",
  "CREATE INDEX career_roguelike_runs_account_idx ON career_roguelike_runs (account_id)",
  `CREATE TABLE career_roguelike_matches (
    run_id uuid NOT NULL REFERENCES career_roguelike_runs(id) ON DELETE CASCADE,
    match_id text NOT NULL,
    won boolean NOT NULL,
    stake text NOT NULL,
    played_at bigint NOT NULL,
    PRIMARY KEY (run_id, match_id)
  )`,
];

export const careerRoguelike: Migration = {
  id: "097-career-roguelike",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
