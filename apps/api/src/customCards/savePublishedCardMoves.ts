import type { CustomBuildReference } from "@aegis/shared/customCards/CustomBuildReference";
import type { CustomCardMove } from "@aegis/shared/customCards/CustomCardMove";
import type { Queryable } from "#api/db/migrator";

type Params = CustomBuildReference & { database: Queryable };

export async function savePublishedCardMoves({ database, setId, build }: Params): Promise<void> {
  const { rows: moves } = await database.query<CustomCardMove>(
    `SELECT moved_from AS "from", card_number AS "to" FROM custom_set_cards
     WHERE set_id=$1 AND moved_from IS NOT NULL ORDER BY card_number`,
    [setId],
  );
  if (moves.length === 0) {
    return;
  }
  await database.query("UPDATE custom_set_builds SET card_moves=$3 WHERE set_id=$1 AND build=$2", [
    setId,
    build,
    JSON.stringify(moves),
  ]);
  await database.query("UPDATE custom_set_cards SET moved_from=NULL WHERE set_id=$1 AND moved_from IS NOT NULL", [
    setId,
  ]);
}
