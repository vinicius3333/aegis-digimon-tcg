import type { AccountStore } from "#api/accounts/AccountStore";
import { aiReadingLimits } from "#api/customCards/aiReading/aiReadingLimits";
import { runCustomCardsTransaction } from "#api/customCards/runCustomCardsTransaction";

export type AiReading = { script: string | null };
type SaveParams = AiReading & { key: string };
type UsedReading = { accountId: string; day: number };

const DAY_MS = 86_400_000;

export class AiReadingStore {
  constructor(private readonly accounts: AccountStore) {}

  async find(key: string): Promise<AiReading | undefined> {
    await this.accounts.ensureReady();
    const { rows } = await this.accounts.pool.query<AiReading>("SELECT script FROM custom_ai_readings WHERE key=$1", [
      key,
    ]);
    return rows[0];
  }

  async save({ key, script }: SaveParams): Promise<void> {
    await this.accounts.pool.query(
      "INSERT INTO custom_ai_readings (key, script, created_at) VALUES ($1,$2,$3) ON CONFLICT (key) DO NOTHING",
      [key, script, Date.now()],
    );
  }

  async useDailyReading(accountId: string): Promise<UsedReading | undefined> {
    const day = Math.floor(Date.now() / DAY_MS);
    return runCustomCardsTransaction({
      accounts: this.accounts,
      accountId,
      work: async (database) => {
        const { rows } = await database.query<{ reading_count: number }>(
          "SELECT reading_count FROM custom_ai_usage WHERE account_id=$1 AND day=$2",
          [accountId, day],
        );
        const usedCount = rows[0]?.reading_count ?? 0;
        if (usedCount >= aiReadingLimits.readingsPerDay) {
          return undefined;
        }
        await database.query(
          `INSERT INTO custom_ai_usage (account_id, day, reading_count) VALUES ($1,$2,$3)
           ON CONFLICT (account_id) DO UPDATE SET day=excluded.day, reading_count=excluded.reading_count`,
          [accountId, day, usedCount + 1],
        );
        return { accountId, day };
      },
    });
  }

  async returnDailyReading({ accountId, day }: UsedReading): Promise<void> {
    await this.accounts.pool.query(
      "UPDATE custom_ai_usage SET reading_count = reading_count - 1 WHERE account_id=$1 AND day=$2 AND reading_count > 0",
      [accountId, day],
    );
  }
}
