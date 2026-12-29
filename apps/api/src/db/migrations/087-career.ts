import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  `CREATE TABLE career_profiles (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    starters jsonb NOT NULL,
    bits integer NOT NULL DEFAULT 0 CHECK (bits >= 0),
    data integer NOT NULL DEFAULT 0 CHECK (data >= 0),
    choices jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at bigint NOT NULL
  )`,
  `CREATE TABLE career_collections (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    scope text NOT NULL,
    cards jsonb NOT NULL,
    packs jsonb NOT NULL,
    decks jsonb NOT NULL,
    PRIMARY KEY (account_id, scope)
  )`,
  `CREATE TABLE career_battles (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    match_id text NOT NULL,
    foe_id text NOT NULL,
    won boolean NOT NULL,
    goal_met boolean NOT NULL,
    reward jsonb NOT NULL,
    played_at bigint NOT NULL,
    PRIMARY KEY (account_id, match_id)
  )`,
  "CREATE INDEX career_battles_played_idx ON career_battles (account_id, played_at)",
  `CREATE TABLE career_league_entries (
    season integer NOT NULL,
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    starter text NOT NULL,
    rating integer NOT NULL,
    wins integer NOT NULL DEFAULT 0,
    losses integer NOT NULL DEFAULT 0,
    packs_claimed integer NOT NULL DEFAULT 0,
    joined_at bigint NOT NULL,
    merged_at bigint,
    PRIMARY KEY (season, account_id)
  )`,
  "CREATE INDEX career_league_entries_account_idx ON career_league_entries (account_id, merged_at)",
  "CREATE INDEX career_league_entries_rating_idx ON career_league_entries (season, rating)",
  `CREATE TABLE career_league_matches (
    match_id text PRIMARY KEY,
    season integer NOT NULL,
    format text NOT NULL,
    first_account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
    second_account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
    winner_account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
    first_change integer NOT NULL,
    second_change integer NOT NULL,
    finished_at bigint NOT NULL
  )`,
  "CREATE INDEX career_league_matches_pair_idx ON career_league_matches (first_account_id, second_account_id, finished_at)",
];

export const career: Migration = {
  id: "087-career",
  up: async (db) => {
    const previous = await db.query("SELECT 1 FROM schema_migrations WHERE id = '078-career'");
    if (previous.rows.length > 0) return;
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
