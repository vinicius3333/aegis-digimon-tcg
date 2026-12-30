import type { CareerCounts, CareerState } from "#shared/career/CareerContracts";
import type { Friend } from "#shared/friends/Friend";

export type CareerTrade = {
  id: string;
  friend: Friend;
  isIncoming: boolean;
  givesId: string;
  receivesId: string;
  createdAt: number;
  expiresAt: number;
};

export type CareerTradeFriend = Friend & { hasCareer: boolean };

export type CareerTrades = { friends: CareerTradeFriend[]; trades: CareerTrade[]; tradesLeft: number };

export type CareerTradeOptions = { gives: CareerCounts; receives: CareerCounts };

export type CareerTradeOffer = { friendId: string; givesId: string; receivesId: string };

export type CareerTradeResult = { state: CareerState; trades: CareerTrades };
