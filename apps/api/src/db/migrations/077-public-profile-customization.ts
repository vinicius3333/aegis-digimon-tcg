import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS showcase_deck_id uuid REFERENCES public_decks(id) ON DELETE SET NULL",
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS favorite_card_id text",
];

export const publicProfileCustomization: Migration = {
  id: "077-public-profile-customization",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
