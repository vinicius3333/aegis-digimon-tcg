import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { careerRecords } from "#api/career/careerRecords";
import { addCareerCards } from "#api/career/trades/addCareerCards.fixture";

const enabled = process.env.POSTGRES_TESTS === "1";
const connection = process.env.POSTGRES_TEST_URL;
const schema = `career_trades_${randomUUID().replaceAll("-", "")}`;
const clock = { now: () => careerLeagueCalendar.startsAt + 60_000 };
const firstCard = "BT1-009";
const secondCard = "BT1-011";

describe.skipIf(!enabled)("career trades across connections", () => {
  let admin: Pool;
  let accounts: AccountStore;
  let otherAccounts: AccountStore;
  let career: CareerStore;
  let otherCareer: CareerStore;
  let firstId: string;
  let secondId: string;

  beforeAll(async () => {
    if (!connection) {
      throw new Error("POSTGRES_TEST_URL required");
    }
    admin = new Pool({ connectionString: connection });
    await admin.query(`CREATE SCHEMA ${schema}`);
    accounts = new AccountStore(new Pool({ connectionString: connection, options: `-c search_path=${schema}` }));
    otherAccounts = new AccountStore(new Pool({ connectionString: connection, options: `-c search_path=${schema}` }));
    await accounts.ensureReady();
    career = new CareerStore(accounts, clock);
    otherCareer = new CareerStore(otherAccounts, clock);
  });

  beforeEach(async () => {
    firstId = await createPlayer({ [firstCard]: 3 });
    secondId = await createPlayer({ [secondCard]: 3 });
    await accounts.pool.query("INSERT INTO friendships (account_id,friend_id,created_at) VALUES ($1,$2,1),($2,$1,1)", [
      firstId,
      secondId,
    ]);
  });

  afterAll(async () => {
    await Promise.all([accounts?.close(), otherAccounts?.close()]);
    await admin?.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin?.end();
  });

  async function createPlayer(printings: Record<string, number>) {
    const { id } = await accounts.accountForIdentity("discord", randomUUID(), "Tamer");
    await career.start({ accountId: id, starter: CareerStarter.AGUMON.value });
    await addCareerCards({ accounts, accountId: id, printings });
    return id;
  }

  async function offer({ senderId, givesId, receivesId }: { senderId: string; givesId: string; receivesId: string }) {
    const friendId = senderId === firstId ? secondId : firstId;
    await career.trades.offer({ accountId: senderId, friendId, givesId, receivesId });
    return (await career.trades.getTrades(friendId)).trades.find((trade) => trade.isIncoming)!.id;
  }

  async function countCopies() {
    const [first, second] = await Promise.all(
      [firstId, secondId].map(async (id) => (await career.getState(id)).profile!.collection.cards),
    );
    return {
      first: [first![firstCard] ?? 0, first![secondCard] ?? 0],
      second: [second![firstCard] ?? 0, second![secondCard] ?? 0],
    };
  }

  it("lets two friends accept crossed offers at the same time without losing or creating a copy", async () => {
    const toSecond = await offer({ senderId: firstId, givesId: firstCard, receivesId: secondCard });
    const toFirst = await offer({ senderId: secondId, givesId: secondCard, receivesId: firstCard });
    const readProfile = careerRecords.readProfile;
    const slowRead = vi.spyOn(careerRecords, "readProfile").mockImplementation(async (params) => {
      const profile = await readProfile(params);
      await wait(100);
      return profile;
    });
    const results = await Promise.allSettled([
      career.trades.accept({ accountId: secondId, tradeId: toSecond }),
      otherCareer.trades.accept({ accountId: firstId, tradeId: toFirst }),
    ]);
    slowRead.mockRestore();
    expect(results.map(({ status }) => status)).toEqual(["fulfilled", "fulfilled"]);
    expect(await countCopies()).toEqual({ first: [1, 2], second: [2, 1] });
  });

  it("moves the cards once when the same offer is accepted twice in parallel", async () => {
    const tradeId = await offer({ senderId: firstId, givesId: firstCard, receivesId: secondCard });
    const results = await Promise.allSettled([
      career.trades.accept({ accountId: secondId, tradeId }),
      otherCareer.trades.accept({ accountId: secondId, tradeId }),
      career.trades.accept({ accountId: secondId, tradeId }),
    ]);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    for (const result of results.filter(({ status }) => status === "rejected")) {
      expect(result).toMatchObject({ reason: { code: "trade-closed" } });
    }
    expect(await countCopies()).toEqual({ first: [2, 1], second: [1, 2] });
  });

  it("either accepts or cancels an offer, never both", async () => {
    const tradeId = await offer({ senderId: firstId, givesId: firstCard, receivesId: secondCard });
    const [accepted, cancelled] = await Promise.allSettled([
      career.trades.accept({ accountId: secondId, tradeId }),
      otherCareer.trades.cancel({ accountId: firstId, tradeId }),
    ]);
    expect([accepted.status, cancelled.status].sort()).toEqual(["fulfilled", "rejected"]);
    const moved = accepted.status === "fulfilled" ? 1 : 0;
    expect(await countCopies()).toEqual({ first: [3 - moved, moved], second: [moved, 3 - moved] });
  });

  it("keeps the accepted trade when its notification fails", async () => {
    const tradeId = await offer({ senderId: firstId, givesId: firstCard, receivesId: secondCard });
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await accounts.pool.query(
      "ALTER TABLE notifications ADD CONSTRAINT reject_trades CHECK (kind <> 'career_trade_accepted') NOT VALID",
    );
    try {
      await career.trades.accept({ accountId: secondId, tradeId });
      expect(log).toHaveBeenCalledOnce();
    } finally {
      await accounts.pool.query("ALTER TABLE notifications DROP CONSTRAINT reject_trades");
      log.mockRestore();
    }
    expect(await countCopies()).toEqual({ first: [2, 1], second: [1, 2] });
  });
});
