import type { Migration } from "#api/db/migrator";

export const customDeckBuilds: Migration = {
  id: "096-custom-deck-builds",
  lock: "LOCK TABLE custom_set_cards, custom_set_builds, custom_decks IN ACCESS EXCLUSIVE MODE NOWAIT",
  up: async (db) => {
    await db.query("ALTER TABLE custom_set_cards ADD COLUMN IF NOT EXISTS moved_from integer");
    await db.query("ALTER TABLE custom_set_builds ADD COLUMN IF NOT EXISTS card_moves jsonb");
    await db.query("ALTER TABLE custom_decks ADD COLUMN IF NOT EXISTS build integer");
  },
};
