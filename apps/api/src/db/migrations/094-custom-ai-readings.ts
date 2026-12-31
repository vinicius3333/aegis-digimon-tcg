import type { Migration } from "#api/db/migrator";

export const customAiReadings: Migration = {
  id: "094-custom-ai-readings",
  up: `CREATE TABLE custom_ai_readings (
    key text PRIMARY KEY,
    script text,
    created_at bigint NOT NULL
  );
  CREATE TABLE custom_ai_usage (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    day integer NOT NULL,
    reading_count integer NOT NULL
  );`,
};
