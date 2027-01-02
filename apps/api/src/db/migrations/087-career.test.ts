import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { migrations } from "#api/db/migrations/index";
import { career } from "#api/db/migrations/087-career";
import { runMigrations } from "#api/db/migrator";

it("preserves profiles created with the preview Career migration when applying the new registry", async () => {
  const pool = createMemoryPool();
  try {
    await runMigrations(pool, [...migrations.filter(({ id }) => id < "078"), { ...career, id: "078-career" }]);
    const accountId = randomUUID();
    await pool.query("INSERT INTO accounts (id, display_name, created_at) VALUES ($1, 'Tamer', 1)", [accountId]);
    await pool.query(
      "INSERT INTO career_profiles (account_id, starters, bits, data, created_at) VALUES ($1, '[]', 500, 100, 1)",
      [accountId],
    );
    expect(await runMigrations(pool, migrations)).toContain(career.id);
    expect((await pool.query("SELECT bits, data FROM career_profiles WHERE account_id=$1", [accountId])).rows).toEqual([
      { bits: 500, data: 100 },
    ]);
    expect(await runMigrations(pool, migrations)).toEqual([]);
  } finally {
    await pool.end();
  }
});
