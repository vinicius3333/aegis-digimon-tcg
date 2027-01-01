import type { CustomBuildPayload } from "@aegis/shared/customCards/CustomBuildContracts";
import type { CustomDeckContents } from "@aegis/shared/customCards/CustomDeckContracts";
import { formatCustomDeckEntry } from "@aegis/shared/customCards/formatCustomDeckEntry";
import type { Queryable } from "#api/db/migrator";

type Params = { database: Queryable; accountId: string; setId: string; from: number; to: number };
type SetRow = { showcase_decks: CustomDeckContents[]; retired_card_numbers: number[]; payload: string | null };
type CardRow = { card_number: number; moved_from: number | null };
type DeckRow = { deck_id: string; main_deck: string[]; egg_deck: string[] };

export async function moveCustomCard({ database, accountId, setId, from, to }: Params): Promise<void> {
  const { rows: sets } = await database.query<SetRow>(
    `SELECT s.showcase_decks, s.retired_card_numbers, b.payload FROM custom_sets s
     LEFT JOIN custom_set_builds b ON b.set_id=s.id AND b.build=s.published_build WHERE s.id=$1`,
    [setId],
  );
  const { showcase_decks: showcaseDecks, retired_card_numbers: retiredCardNumbers, payload } = sets[0]!;
  const published = payload === null ? undefined : (JSON.parse(payload) as CustomBuildPayload);
  const isPublished = published?.cards.some(({ definition }) => definition.custom.cardNumber === from) === true;
  const [oldEntry, newEntry] = [from, to].map((cardNumber) => formatCustomDeckEntry(cardNumber));
  const { rows: cards } = await database.query<CardRow>(
    "SELECT card_number, moved_from FROM custom_set_cards WHERE set_id=$1 AND (card_number=$2 OR moved_from=$2)",
    [setId, from],
  );
  const isOriginalCard = isPublished && !cards.some((card) => card.moved_from === from);
  const publishedNumber = cards.find((card) => card.card_number === from)?.moved_from ?? (isOriginalCard ? from : null);
  const moveEntries = (entries: readonly string[]) => entries.map((entry) => (entry === oldEntry ? newEntry : entry));
  await database.query("UPDATE custom_set_cards SET card_number=$3, moved_from=$4 WHERE set_id=$1 AND card_number=$2", [
    setId,
    from,
    to,
    publishedNumber === to ? null : publishedNumber,
  ]);
  await database.query("UPDATE custom_sets SET showcase_decks=$2, retired_card_numbers=$3 WHERE id=$1", [
    setId,
    JSON.stringify(
      showcaseDecks.map((deck) => ({
        ...deck,
        mainDeck: moveEntries(deck.mainDeck),
        eggDeck: moveEntries(deck.eggDeck),
      })),
    ),
    JSON.stringify([...retiredCardNumbers.filter((retired) => retired !== to), ...(isPublished ? [from] : [])]),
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
