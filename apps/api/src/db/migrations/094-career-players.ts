import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  "ALTER TABLE career_profiles ADD COLUMN challenges jsonb NOT NULL DEFAULT '{}'::jsonb",
  `CREATE TABLE career_player_matches (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    match_id text NOT NULL,
    opponent_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
    kind text NOT NULL,
    outcome text NOT NULL,
    paid boolean NOT NULL,
    reward jsonb NOT NULL,
    played_at bigint NOT NULL,
    PRIMARY KEY (account_id, match_id)
  )`,
  "CREATE INDEX career_player_matches_pair_idx ON career_player_matches (account_id, opponent_id, played_at)",
  "CREATE INDEX career_player_matches_played_idx ON career_player_matches (account_id, played_at)",
  `CREATE TABLE career_trades (
    id uuid PRIMARY KEY,
    sender_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    recipient_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    sender_card text NOT NULL,
    recipient_card text NOT NULL,
    status text NOT NULL,
    created_at bigint NOT NULL,
    closed_at bigint
  )`,
  "CREATE INDEX career_trades_sender_idx ON career_trades (sender_id, status, created_at)",
  "CREATE INDEX career_trades_recipient_idx ON career_trades (recipient_id, status, created_at)",
];

export const careerPlayers: Migration = {
  id: "094-career-players",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
