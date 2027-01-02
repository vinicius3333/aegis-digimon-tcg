import { CustomBuildKind } from "@aegis/shared/customCards/CustomBuildKind";
import type { CustomBuildReference } from "@aegis/shared/customCards/CustomBuildReference";
import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";
import { CustomCardsError } from "@aegis/shared/customCards/CustomCardsError";
import type { CustomDeck, PutCustomDeckRequest } from "@aegis/shared/customCards/CustomDeckContracts";
import type { AccountStore } from "#api/accounts/AccountStore";
import type { CustomCardMove } from "@aegis/shared/customCards/CustomCardMove";
import { CustomCardsFailure } from "#api/customCards/CustomCardsFailure";
import { customSetSharedCondition } from "#api/customCards/customSetSharedCondition";
import { renumberCustomDeck } from "#api/customCards/renumberCustomDeck";
import { requireAllowedCustomText } from "#api/customCards/requireAllowedCustomText";
import { runCustomCardsTransaction } from "#api/customCards/runCustomCardsTransaction";

type DeckTarget = { accountId: string; deckId: string };
type ListParams = { accountId: string; target?: CustomBuildReference };
type DeckRow = {
  deck_id: string;
  set_id: string;
  name: string;
  main_deck: string[];
  egg_deck: string[];
  updated_at: string;
  build: number | null;
  owner_id: string;
  used_build: number | null;
};
type SetRow = Pick<DeckRow, "owner_id" | "used_build">;
type BuildRow = { set_id: string; build: number; kind: CustomBuildKind; card_moves: CustomCardMove[] | null };
type DraftMoveRow = CustomCardMove & { set_id: string };

const DRAFT_NUMBERS = Number.POSITIVE_INFINITY;

export class CustomDeckStore {
  constructor(private readonly accounts: AccountStore) {}

  async list({ accountId, target }: ListParams): Promise<CustomDeck[]> {
    await this.accounts.ensureReady();
    const { rows } = await this.accounts.pool.query<DeckRow>(
      `SELECT d.deck_id, d.set_id, d.name, d.main_deck, d.egg_deck, d.updated_at, d.build, s.account_id AS owner_id,
         COALESCE(l.build, s.published_build) AS used_build
       FROM custom_decks d JOIN custom_sets s ON s.id=d.set_id
         LEFT JOIN custom_set_library l ON l.set_id=d.set_id AND l.account_id=d.account_id
       WHERE d.account_id=$1 ORDER BY d.updated_at DESC, d.deck_id`,
      [accountId],
    );
    const { rows: builds } = await this.accounts.pool.query<BuildRow>(
      `SELECT set_id, build, kind, card_moves FROM custom_set_builds
       WHERE (card_moves IS NOT NULL OR (set_id=$2 AND build=$3))
         AND set_id IN (SELECT set_id FROM custom_decks WHERE account_id=$1)
       ORDER BY build`,
      [accountId, target?.setId ?? null, target?.build ?? null],
    );
    const { rows: draftMoves } = await this.accounts.pool.query<DraftMoveRow>(
      `SELECT c.set_id, c.moved_from AS "from", c.card_number AS "to"
       FROM custom_set_cards c JOIN custom_sets s ON s.id=c.set_id
       WHERE s.account_id=$1 AND c.moved_from IS NOT NULL`,
      [accountId],
    );
    return rows.map((row) => {
      const isOwner = row.owner_id === accountId;
      const setBuilds = builds.filter(({ set_id: setId }) => setId === row.set_id);
      const build = target?.setId === row.set_id ? target.build : row.used_build;
      const isPreview = setBuilds.some(
        (entry) => entry.build === build && entry.kind === CustomBuildKind.PREVIEW.value,
      );
      const fromBuild = row.build ?? (isOwner ? DRAFT_NUMBERS : 0);
      const cards = renumberCustomDeck({
        deck: { mainDeck: row.main_deck, eggDeck: row.egg_deck },
        history: [
          ...setBuilds.map((entry) => ({ build: entry.build, moves: entry.card_moves ?? [] })),
          { build: DRAFT_NUMBERS, moves: draftMoves.filter(({ set_id: setId }) => setId === row.set_id) },
        ],
        fromBuild,
        toBuild: isOwner && (isPreview || build === null) ? DRAFT_NUMBERS : (build ?? fromBuild),
      });
      return {
        deckId: row.deck_id,
        setId: row.set_id,
        name: row.name,
        ...cards,
        updatedAt: Number(row.updated_at),
        ...(build !== null && { build }),
      };
    });
  }

  async put({
    accountId,
    deckId,
    input: { build, ...input },
  }: DeckTarget & { input: PutCustomDeckRequest }): Promise<CustomDeck> {
    requireAllowedCustomText([input.name]);
    return runCustomCardsTransaction({
      accounts: this.accounts,
      accountId,
      work: async (database) => {
        const { rows: sets } = await database.query<SetRow>(
          `SELECT s.account_id AS owner_id, COALESCE(l.build, s.published_build) AS used_build
           FROM custom_sets s LEFT JOIN custom_set_library l ON l.set_id=s.id AND l.account_id=$4
           WHERE s.id=$3 AND ((s.account_id=$4 AND s.deleted_at IS NULL) OR (${customSetSharedCondition.sql}))`,
          [...customSetSharedCondition.values, input.setId, accountId],
        );
        const set = sets[0];
        if (set === undefined) {
          throw new CustomCardsFailure(CustomCardsError.SET_NOT_FOUND.value);
        }
        const { rows: previews } = await database.query(
          "SELECT 1 FROM custom_set_builds WHERE set_id=$1 AND build=$2 AND kind=$3",
          [input.setId, build ?? null, CustomBuildKind.PREVIEW.value],
        );
        const others = await database.query<{ count: string }>(
          "SELECT count(*) AS count FROM custom_decks WHERE account_id=$1 AND deck_id<>$2",
          [accountId, deckId],
        );
        if (Number(others.rows[0]?.count) >= customCardLimits.decksPerAccount) {
          throw new CustomCardsFailure(CustomCardsError.LIMIT_REACHED.value);
        }
        const usedBuild = build ?? set.used_build;
        const deck = {
          deckId,
          ...input,
          updatedAt: Date.now(),
          ...(usedBuild !== null && { build: usedBuild }),
        };
        await database.query(
          `INSERT INTO custom_decks (account_id, deck_id, set_id, name, main_deck, egg_deck, updated_at, build)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (account_id, deck_id) DO UPDATE SET set_id=excluded.set_id, name=excluded.name,
             main_deck=excluded.main_deck, egg_deck=excluded.egg_deck, updated_at=excluded.updated_at,
             build=excluded.build`,
          [
            accountId,
            deckId,
            deck.setId,
            deck.name,
            JSON.stringify(deck.mainDeck),
            JSON.stringify(deck.eggDeck),
            deck.updatedAt,
            set.owner_id === accountId && previews.length > 0 ? null : usedBuild,
          ],
        );
        return deck;
      },
    });
  }

  async delete({ accountId, deckId }: DeckTarget): Promise<void> {
    await this.accounts.ensureReady();
    const deleted = await this.accounts.pool.query("DELETE FROM custom_decks WHERE account_id=$1 AND deck_id=$2", [
      accountId,
      deckId,
    ]);
    if (deleted.rowCount !== 1) {
      throw new CustomCardsFailure(CustomCardsError.DECK_NOT_FOUND.value);
    }
  }
}
