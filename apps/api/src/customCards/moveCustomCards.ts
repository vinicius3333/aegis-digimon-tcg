import type { CustomBuildPayload } from "@aegis/shared/customCards/CustomBuildContracts";
import type { CustomCardMove } from "@aegis/shared/customCards/CustomCardMove";
import type { CustomDeckContents } from "@aegis/shared/customCards/CustomDeckContracts";
import { formatCustomDeckEntry } from "@aegis/shared/customCards/formatCustomDeckEntry";
import type { Queryable } from "#api/db/migrator";

type Params = { database: Queryable; accountId: string; setId: string; moves: readonly CustomCardMove[] };
type SetRow = { showcase_decks: CustomDeckContents[]; retired_card_numbers: number[]; payload: string | null };
type CardRow = { card_number: number; moved_from: number | null };
type DeckRow = { deck_id: string; main_deck: string[]; egg_deck: string[] };

export async function moveCustomCards({ database, accountId, setId, moves }: Params): Promise<void> {
  const { rows: sets } = await database.query<SetRow>(
    `SELECT s.showcase_decks, s.retired_card_numbers, b.payload FROM custom_sets s
     LEFT JOIN custom_set_builds b ON b.set_id=s.id AND b.build=s.published_build WHERE s.id=$1`,
    [setId],
  );
  const { showcase_decks: showcaseDecks, retired_card_numbers: retiredCardNumbers, payload } = sets[0]!;
  const published = payload === null ? undefined : (JSON.parse(payload) as CustomBuildPayload);
  const publishedNumbers = new Set(published?.cards.map(({ definition }) => definition.custom.cardNumber));
  const { rows: cards } = await database.query<CardRow>(
    "SELECT card_number, moved_from FROM custom_set_cards WHERE set_id=$1",
    [setId],
  );
  const movedFrom = new Map(cards.map((card) => [card.card_number, card.moved_from]));
  const leftNumbers = new Set(movedFrom.values());
  const getOrigin = ({ from, to }: CustomCardMove): number | null => {
    const isOriginalCard = publishedNumbers.has(from) && !leftNumbers.has(from);
    const origin = movedFrom.get(from) ?? (isOriginalCard || publishedNumbers.has(to) ? from : null);
    return origin === to ? null : origin;
  };
  for (const { from } of moves) {
    await database.query("UPDATE custom_set_cards SET card_number=$3 WHERE set_id=$1 AND card_number=$2", [
      setId,
      from,
      -from,
    ]);
  }
  for (const move of moves) {
    await database.query(
      "UPDATE custom_set_cards SET card_number=$3, moved_from=$4 WHERE set_id=$1 AND card_number=$2",
      [setId, -move.from, move.to, getOrigin(move)],
    );
  }
  const newEntries = new Map<string, string>(
    moves.map(({ from, to }) => [formatCustomDeckEntry(from), formatCustomDeckEntry(to)]),
  );
  const moveEntries = (entries: readonly string[]) => entries.map((entry) => newEntries.get(entry) ?? entry);
  const filledNumbers = new Set(moves.map(({ to }) => to));
  const freedNumbers = moves.flatMap(({ from }) =>
    publishedNumbers.has(from) && !filledNumbers.has(from) ? [from] : [],
  );
  await database.query("UPDATE custom_sets SET showcase_decks=$2, retired_card_numbers=$3 WHERE id=$1", [
    setId,
    JSON.stringify(
      showcaseDecks.map((deck) => ({
        ...deck,
        mainDeck: moveEntries(deck.mainDeck),
        eggDeck: moveEntries(deck.eggDeck),
      })),
    ),
    JSON.stringify([...retiredCardNumbers.filter((retired) => !filledNumbers.has(retired)), ...freedNumbers]),
  ]);
  const { rows: decks } = await database.query<DeckRow>(
    "SELECT deck_id, main_deck, egg_deck FROM custom_decks WHERE account_id=$1 AND set_id=$2 AND build IS NULL",
    [accountId, setId],
  );
  for (const { deck_id: deckId, main_deck: mainDeck, egg_deck: eggDeck } of decks) {
    await database.query("UPDATE custom_decks SET main_deck=$3, egg_deck=$4 WHERE account_id=$1 AND deck_id=$2", [
      accountId,
      deckId,
      JSON.stringify(moveEntries(mainDeck)),
      JSON.stringify(moveEntries(eggDeck)),
    ]);
  }
}
