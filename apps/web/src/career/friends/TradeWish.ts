export const TradeWish = {
  MISSING: { name: "MISSING", value: "missing", labelKey: "career.cards.showMissing" },
  DECKS: { name: "DECKS", value: "decks", labelKey: "careerFriends.trade.showDecks" },
} as const;

export type TradeWish = (typeof TradeWish)[keyof typeof TradeWish]["value"];
