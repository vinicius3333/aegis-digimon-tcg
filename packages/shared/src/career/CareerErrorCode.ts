export const CareerErrorCode = {
  NOT_STARTED: { name: "NOT_STARTED", value: "not-started", status: 409 },
  ALREADY_OWNED: { name: "ALREADY_OWNED", value: "already-owned", status: 409 },
  LOCKED: { name: "LOCKED", value: "locked", status: 403 },
  NOT_ENOUGH_BITS: { name: "NOT_ENOUGH_BITS", value: "not-enough-bits", status: 409 },
  NOT_ENOUGH_DATA: { name: "NOT_ENOUGH_DATA", value: "not-enough-data", status: 409 },
  NO_PACKS: { name: "NO_PACKS", value: "no-packs", status: 409 },
  COLLECTION_CHANGED: { name: "COLLECTION_CHANGED", value: "collection-changed", status: 409 },
  NO_CARDS: { name: "NO_CARDS", value: "no-cards", status: 409 },
  DECK_LIMIT: { name: "DECK_LIMIT", value: "deck-limit", status: 409 },
  INVALID: { name: "INVALID", value: "invalid", status: 400 },
  NOT_JOINED: { name: "NOT_JOINED", value: "not-joined", status: 409 },
  NOT_FRIENDS: { name: "NOT_FRIENDS", value: "not-friends", status: 403 },
  TRADE_CLOSED: { name: "TRADE_CLOSED", value: "trade-closed", status: 409 },
  TRADE_LIMIT: { name: "TRADE_LIMIT", value: "trade-limit", status: 409 },
} as const;

export type CareerErrorCode = (typeof CareerErrorCode)[keyof typeof CareerErrorCode]["value"];
