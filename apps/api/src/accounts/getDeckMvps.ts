import type { DeckPerformanceRecord } from "@aegis/shared/decks/DeckPerformanceRecord";
import type { Queryable } from "#api/db/migrator";

type Params = { db: Queryable; accountId: string };

export async function getDeckMvps({ db, accountId }: Params) {
  const result = await db.query<{ deck_id: string; card_id: string; finishes: number }>(
    `SELECT deck_id, record->>'winningAttackCardId' AS card_id, count(*)::int AS finishes,
            max((record->>'finishedAt')::bigint) AS latest
     FROM account_deck_matches
     WHERE account_id=$1 AND record->>'opponentKind'='human' AND record->>'mode'<>'bot'
       AND record->>'result'='win' AND record->>'winningAttackCardId' IS NOT NULL
     GROUP BY deck_id, record->>'winningAttackCardId'
     ORDER BY finishes DESC, latest DESC, card_id`,
    [accountId],
  );
  const mvps = new Map<string, NonNullable<DeckPerformanceRecord["mvp"]>>();
  for (const row of result.rows) {
    if (!mvps.has(row.deck_id)) {
      mvps.set(row.deck_id, { cardId: row.card_id, winningAttacks: row.finishes });
    }
  }
  return mvps;
}
