export const FriendsDesk = {
  BATTLE: { name: "BATTLE", value: "battle" },
  TRADES: { name: "TRADES", value: "trades" },
} as const;

export type FriendsDesk = (typeof FriendsDesk)[keyof typeof FriendsDesk]["value"];
