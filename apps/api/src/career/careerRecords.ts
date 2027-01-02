import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import type { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import type { CareerBoosterChoice, CareerCollection } from "@aegis/shared/career/CareerContracts";
import type { CareerStarter } from "@aegis/shared/career/CareerStarter";
import type { Queryable } from "#api/db/migrator";

export type CareerProfileRecord = {
  starters: [CareerStarter, ...CareerShopStarter[]];
  bits: number;
  data: number;
  choices: CareerBoosterChoice[];
  challenges: Partial<Record<CareerChallenge, number>>;
};

type AccountParams = { db: Queryable; accountId: string };

type ReadProfileParams = AccountParams & { lock?: boolean };

type SaveProfileParams = AccountParams & { profile: CareerProfileRecord };

type SaveCollectionParams = AccountParams & { collection: CareerCollection };

export type CareerVictoryRecord = { foeId: string; goalMet: boolean; firstAt: number };

const collectionScope = "journey";

export const careerRecords = {
  async readProfile({ db, accountId, lock = false }: ReadProfileParams): Promise<CareerProfileRecord | undefined> {
    const { rows } = await db.query<CareerProfileRecord>(
      `SELECT starters, bits, data, choices, challenges FROM career_profiles WHERE account_id=$1${lock ? " FOR UPDATE" : ""}`,
      [accountId],
    );
    const profile = rows[0];
    return profile && { ...profile, choices: profile.choices.map(({ foeId }) => ({ foeId })) };
  },

  async saveProfile({ db, accountId, profile }: SaveProfileParams): Promise<void> {
    await db.query(
      "UPDATE career_profiles SET starters=$2, bits=$3, data=$4, choices=$5, challenges=$6 WHERE account_id=$1",
      [
        accountId,
        JSON.stringify(profile.starters),
        profile.bits,
        profile.data,
        JSON.stringify(profile.choices),
        JSON.stringify(profile.challenges),
      ],
    );
  },

  async readCollection({ db, accountId }: AccountParams): Promise<CareerCollection> {
    const { rows } = await db.query<CareerCollection>(
      "SELECT cards, packs, decks FROM career_collections WHERE account_id=$1 AND scope=$2",
      [accountId, collectionScope],
    );
    const collection = rows[0] ?? { cards: {}, packs: {}, decks: [] };
    for (const [printingId, amount] of Object.entries(collection.cards)) {
      const cardId = getCareerBaseCardId(printingId);
      if (cardId !== printingId) {
        collection.alternateArts ??= {};
        collection.alternateArts[printingId] = amount;
        collection.cards[cardId] = (collection.cards[cardId] ?? 0) + amount;
        delete collection.cards[printingId];
      }
    }
    return collection;
  },

  async saveCollection({ db, accountId, collection }: SaveCollectionParams): Promise<void> {
    await db.query(
      `INSERT INTO career_collections (account_id, scope, cards, packs, decks) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (account_id, scope) DO UPDATE SET cards=EXCLUDED.cards, packs=EXCLUDED.packs, decks=EXCLUDED.decks`,
      [
        accountId,
        collectionScope,
        JSON.stringify(getCareerPrintings(collection)),
        JSON.stringify(collection.packs),
        JSON.stringify(collection.decks),
      ],
    );
  },

  async readVictories({ db, accountId }: AccountParams): Promise<CareerVictoryRecord[]> {
    const { rows } = await db.query<{ foe_id: string; goals: string; first_at: string }>(
      `SELECT foe_id, SUM(CASE WHEN goal_met THEN 1 ELSE 0 END) AS goals, MIN(played_at) AS first_at
       FROM career_battles WHERE account_id=$1 AND won=true GROUP BY foe_id`,
      [accountId],
    );
    return rows
      .map((row) => ({ foeId: row.foe_id, goalMet: Number(row.goals) > 0, firstAt: Number(row.first_at) }))
      .sort((left, right) => left.firstAt - right.firstAt);
  },
};
