export const CareerSection = {
  CITY: { name: "CITY", value: "city", path: "", hasDetail: false },
  LAB: { name: "LAB", value: "lab", path: "lab", hasDetail: false },
  JOURNEY: { name: "JOURNEY", value: "journey", path: "journey", hasDetail: true },
  FIGHT: { name: "FIGHT", value: "fight", path: "fight", hasDetail: true },
  ROGUELIKE: { name: "ROGUELIKE", value: "roguelike", path: "arena", hasDetail: true },
  ROGUELIKE_DECKS: { name: "ROGUELIKE_DECKS", value: "roguelike-decks", path: "arena/decks", hasDetail: true },
  FRIENDS: { name: "FRIENDS", value: "friends", path: "friends", hasDetail: true },
  RESULT: { name: "RESULT", value: "result", path: "result", hasDetail: true },
  SHOP: { name: "SHOP", value: "shop", path: "shop", hasDetail: false },
  STARTER: { name: "STARTER", value: "starter", path: "starter", hasDetail: true },
  BOOSTERS: { name: "BOOSTERS", value: "boosters", path: "boosters", hasDetail: false },
  CARDS: { name: "CARDS", value: "cards", path: "cards", hasDetail: false },
  DECKS: { name: "DECKS", value: "decks", path: "decks", hasDetail: true },
} as const;

export type CareerSection = (typeof CareerSection)[keyof typeof CareerSection]["value"];
