import { randomUUID } from "node:crypto";
import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import type {
  CareerTradeFriend,
  CareerTradeOptions,
  CareerTrades,
} from "@aegis/shared/career/trades/CareerTradeContracts";
import { CareerTradeStatus } from "@aegis/shared/career/trades/CareerTradeStatus";
import type { AccountStore } from "#api/accounts/AccountStore";
import { findBlockedAccountIds } from "#api/blocks/findBlockedAccountIds";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { CareerError } from "#api/career/CareerError";
import type { CareerLeagueStore } from "#api/career/CareerLeagueStore";
import { careerRecords } from "#api/career/careerRecords";
import type { CareerTrader } from "#api/career/trades/CareerTrader";
import { listCareerTradeCards } from "#api/career/trades/listCareerTradeCards";
import { readCareerTrader } from "#api/career/trades/readCareerTrader";
import { requireCareerSwap } from "#api/career/trades/requireCareerSwap";
import { isUuid } from "#api/community/CommunityDeckStore";
import type { Queryable } from "#api/db/migrator";
import { FriendStore } from "#api/friends/FriendStore";
import { notify } from "#api/notifications/NotificationStore";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";
import { publishSocialChange } from "#api/social/publishSocialChange";

type Dependencies = { accounts: AccountStore; league: CareerLeagueStore; now: () => number };

type AccountParams = { db: Queryable; accountId: string };

type FriendParams = AccountParams & { friendId: string };

type OptionsParams = { accountId: string; friendId: unknown };

type OfferParams = OptionsParams & { givesId: unknown; receivesId: unknown };

type TradeParams = { accountId: string; tradeId: unknown };

type IncomingParams = AccountParams & { id: string; lock?: boolean };

type CloseParams = TradeParams & { status: CareerTradeStatus; owner: "sender_id" | "recipient_id" };

type AnnounceParams = {
  kind: "career_trade_offered" | "career_trade_accepted";
  accountId: string;
  friendId: string;
};

type SwapParams = { collection: CareerCollection; givesId: string; receivesId: string };

type TradeRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_card: string;
  recipient_card: string;
  created_at: string;
};

const dayMs = 24 * 60 * 60 * 1000;
const tradeMs = careerEconomy.tradeDays * dayMs;

function requireTradeId(tradeId: unknown): string {
  if (typeof tradeId !== "string" || !isUuid(tradeId)) {
    throw new CareerError(CareerErrorCode.TRADE_CLOSED.value);
  }
  return tradeId;
}

function requireFriendId(friendId: unknown): string {
  if (typeof friendId !== "string" || !isUuid(friendId)) {
    throw new CareerError(CareerErrorCode.NOT_FRIENDS.value);
  }
  return friendId;
}

function swapCopies({ collection, givesId, receivesId }: SwapParams): CareerCollection {
  const printings = getCareerPrintings(collection);
  return {
    ...collection,
    cards: addCareerCounts({ counts: printings, added: { [givesId]: -1, [receivesId]: 1 } }),
    alternateArts: undefined,
  };
}

export class CareerTradeStore {
  private readonly accounts: AccountStore;
  private readonly league: CareerLeagueStore;
  private readonly now: () => number;

  constructor({ accounts, league, now }: Dependencies) {
    this.accounts = accounts;
    this.league = league;
    this.now = now;
  }

  async getTrades(accountId: string): Promise<CareerTrades> {
    const friends = await this.listFriends(accountId);
    const db = this.accounts.pool;
    const trades = (await this.readOpenTrades({ db, accountId })).flatMap((row) => {
      const isIncoming = row.recipient_id === accountId;
      const friendId = isIncoming ? row.sender_id : row.recipient_id;
      const friend = friends.find((entry) => entry.accountId === friendId);
      if (!friend) {
        return [];
      }
      const createdAt = Number(row.created_at);
      return [
        {
          id: row.id,
          friend,
          isIncoming,
          givesId: isIncoming ? row.recipient_card : row.sender_card,
          receivesId: isIncoming ? row.sender_card : row.recipient_card,
          createdAt,
          expiresAt: createdAt + tradeMs,
        },
      ];
    });
    return { friends, trades, tradesLeft: await this.countTradesLeft({ db, accountId }) };
  }

  async getOptions({ accountId, friendId: friend }: OptionsParams): Promise<CareerTradeOptions> {
    const friendId = requireFriendId(friend);
    await this.accounts.ensureReady();
    const db = this.accounts.pool;
    await this.requireFriends({ db, accountId, friendId });
    const own = await readCareerTrader({ db, accountId });
    const other = await readCareerTrader({ db, accountId: friendId });
    return {
      gives: listCareerTradeCards({ giver: own, receiver: other }),
      receives: listCareerTradeCards({ giver: other, receiver: own }),
    };
  }

  async offer({ accountId, friendId: friend, givesId, receivesId }: OfferParams): Promise<void> {
    const friendId = requireFriendId(friend);
    if (typeof givesId !== "string" || typeof receivesId !== "string") {
      throw new CareerError(CareerErrorCode.INVALID.value);
    }
    const isNew = await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const sender = await readCareerTrader({ db, accountId, lock: true });
        await this.requireFriends({ db, accountId, friendId });
        const recipient = await readCareerTrader({ db, accountId: friendId });
        requireCareerSwap({ sender, recipient, senderCard: givesId, recipientCard: receivesId });
        const sent = (await this.readOpenTrades({ db, accountId })).filter((row) => row.sender_id === accountId);
        const isRepeated = sent.some(
          (row) => row.recipient_id === friendId && row.sender_card === givesId && row.recipient_card === receivesId,
        );
        if (isRepeated) {
          return false;
        }
        if (sent.length >= careerEconomy.openTradesPerPlayer || (await this.countTradesLeft({ db, accountId })) === 0) {
          throw new CareerError(CareerErrorCode.TRADE_LIMIT.value);
        }
        await db.query(
          `INSERT INTO career_trades (id, sender_id, recipient_id, sender_card, recipient_card, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [randomUUID(), accountId, friendId, givesId, receivesId, CareerTradeStatus.OPEN.value, this.now()],
        );
        return true;
      },
    });
    if (isNew) {
      await this.announce({ kind: "career_trade_offered", accountId, friendId });
    }
  }

  async accept({ accountId, tradeId }: TradeParams): Promise<void> {
    const id = requireTradeId(tradeId);
    await this.accounts.ensureReady();
    const { sender_id: senderId } = await this.requireIncomingTrade({ db: this.accounts.pool, accountId, id });
    await this.league.mergeFinishedSeasons(senderId);
    await runRankedTransaction({
      accounts: this.accounts,
      serialize: false,
      work: async (db) => {
        const traders = new Map<string, CareerTrader>();
        for (const traderId of [senderId, accountId].sort()) {
          traders.set(traderId, await readCareerTrader({ db, accountId: traderId, lock: true }));
        }
        const { sender_card: senderCard, recipient_card: recipientCard } = await this.requireIncomingTrade({
          db,
          accountId,
          id,
          lock: true,
        });
        await this.requireFriends({ db, accountId, friendId: senderId });
        const current = this.league.getSeason();
        for (const traderId of traders.keys()) {
          await this.league.requireSettledJourney({ db, accountId: traderId, current });
          if ((await this.countTradesLeft({ db, accountId: traderId })) === 0) {
            throw new CareerError(CareerErrorCode.TRADE_LIMIT.value);
          }
        }
        const sender = traders.get(senderId)!;
        const recipient = traders.get(accountId)!;
        requireCareerSwap({ sender, recipient, senderCard, recipientCard });
        const scope = CareerScope.JOURNEY.value;
        await careerRecords.saveCollection({
          db,
          accountId: senderId,
          scope,
          collection: swapCopies({ collection: sender.collection, givesId: senderCard, receivesId: recipientCard }),
        });
        await careerRecords.saveCollection({
          db,
          accountId,
          scope,
          collection: swapCopies({ collection: recipient.collection, givesId: recipientCard, receivesId: senderCard }),
        });
        await db.query("UPDATE career_trades SET status=$2, closed_at=$3 WHERE id=$1", [
          id,
          CareerTradeStatus.ACCEPTED.value,
          this.now(),
        ]);
      },
    });
    await this.announce({ kind: "career_trade_accepted", accountId, friendId: senderId });
  }

  async decline(params: TradeParams): Promise<void> {
    await this.close({ ...params, status: CareerTradeStatus.DECLINED.value, owner: "recipient_id" });
  }

  async cancel(params: TradeParams): Promise<void> {
    await this.close({ ...params, status: CareerTradeStatus.CANCELLED.value, owner: "sender_id" });
  }

  private async close({ accountId, tradeId, status, owner }: CloseParams): Promise<void> {
    const id = requireTradeId(tradeId);
    await this.accounts.ensureReady();
    const now = this.now();
    const { rows } = await this.accounts.pool.query(
      `UPDATE career_trades SET status=$3, closed_at=$4
       WHERE id=$1 AND ${owner}=$2 AND status=$5 AND created_at>$6 RETURNING id`,
      [id, accountId, status, now, CareerTradeStatus.OPEN.value, now - tradeMs],
    );
    if (rows.length === 0) {
      throw new CareerError(CareerErrorCode.TRADE_CLOSED.value);
    }
  }

  private async listFriends(accountId: string): Promise<CareerTradeFriend[]> {
    const friends = await new FriendStore(this.accounts).list(accountId);
    const db = this.accounts.pool;
    const blockedIds = await findBlockedAccountIds({ db, accountId });
    const { rows } = await db.query<{ account_id: string }>(
      `SELECT profiles.account_id FROM friendships JOIN career_profiles profiles ON profiles.account_id=friendships.friend_id
       WHERE friendships.account_id=$1`,
      [accountId],
    );
    const careerIds = new Set(rows.map((row) => row.account_id));
    return friends
      .filter((friend) => !blockedIds.has(friend.accountId))
      .map((friend) => ({ ...friend, hasCareer: careerIds.has(friend.accountId) }));
  }

  private async requireFriends({ db, accountId, friendId }: FriendParams): Promise<void> {
    const { rows } = await db.query("SELECT 1 FROM friendships WHERE account_id=$1 AND friend_id=$2", [
      accountId,
      friendId,
    ]);
    if (rows.length === 0 || (await findBlockedAccountIds({ db, accountId })).has(friendId)) {
      throw new CareerError(CareerErrorCode.NOT_FRIENDS.value);
    }
  }

  private async readOpenTrades({ db, accountId }: AccountParams): Promise<TradeRow[]> {
    const { rows } = await db.query<TradeRow>(
      `SELECT trades.id, trades.sender_id, trades.recipient_id, trades.sender_card, trades.recipient_card, trades.created_at
       FROM career_trades trades
       JOIN friendships ON friendships.account_id=trades.sender_id AND friendships.friend_id=trades.recipient_id
       WHERE (trades.sender_id=$1 OR trades.recipient_id=$1) AND trades.status=$2 AND trades.created_at>$3
       ORDER BY trades.created_at DESC, trades.id`,
      [accountId, CareerTradeStatus.OPEN.value, this.now() - tradeMs],
    );
    return rows;
  }

  private async requireIncomingTrade({ db, accountId, id, lock = false }: IncomingParams): Promise<TradeRow> {
    const { rows } = await db.query<TradeRow>(
      `SELECT id, sender_id, recipient_id, sender_card, recipient_card, created_at FROM career_trades
       WHERE id=$1 AND recipient_id=$2 AND status=$3 AND created_at>$4${lock ? " FOR UPDATE" : ""}`,
      [id, accountId, CareerTradeStatus.OPEN.value, this.now() - tradeMs],
    );
    if (!rows[0]) {
      throw new CareerError(CareerErrorCode.TRADE_CLOSED.value);
    }
    return rows[0];
  }

  private async countTradesLeft({ db, accountId }: AccountParams): Promise<number> {
    const { rows } = await db.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM career_trades
       WHERE (sender_id=$1 OR recipient_id=$1) AND status=$2 AND closed_at>$3`,
      [accountId, CareerTradeStatus.ACCEPTED.value, this.now() - dayMs],
    );
    return Math.max(0, careerEconomy.tradesPerDay - Number(rows[0]?.total ?? 0));
  }

  private async announce({ kind, accountId, friendId }: AnnounceParams): Promise<void> {
    const db = this.accounts.pool;
    try {
      const { rows } = await db.query<{ display_name: string }>("SELECT display_name FROM accounts WHERE id=$1", [
        accountId,
      ]);
      await notify(db, {
        accountId: friendId,
        kind,
        subject: `${kind}:${accountId}`,
        payload: { accountId, displayName: rows[0]!.display_name },
        at: this.now(),
      });
    } catch (error) {
      console.error("[career-trade] notification failed", error);
    }
    await publishSocialChange([accountId, friendId]);
  }
}
