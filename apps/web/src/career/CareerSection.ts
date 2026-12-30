export const CareerSection = {
  CITY: { name: "CITY", value: "city", path: "", hasDetail: false },
  LAB: { name: "LAB", value: "lab", path: "lab", hasDetail: false },
  JOURNEY: { name: "JOURNEY", value: "journey", path: "journey", hasDetail: true },
  FIGHT: { name: "FIGHT", value: "fight", path: "fight", hasDetail: true },
  ARENA: { name: "ARENA", value: "arena", path: "arena", hasDetail: false },
  FRIENDS: { name: "FRIENDS", value: "friends", path: "friends", hasDetail: true },
  RESULT: { name: "RESULT", value: "result", path: "result", hasDetail: true },
  SHOP: { name: "SHOP", value: "shop", path: "shop", hasDetail: false },
  STARTER: { name: "STARTER", value: "starter", path: "starter", hasDetail: true },
  BOOSTERS: { name: "BOOSTERS", value: "boosters", path: "boosters", hasDetail: false },
  CARDS: { name: "CARDS", value: "cards", path: "cards", hasDetail: false },
  DECKS: { name: "DECKS", value: "decks", path: "decks", hasDetail: true },
  LEAGUE: { name: "LEAGUE", value: "league", path: "league", hasDetail: true },
  LEAGUE_STARTER: { name: "LEAGUE_STARTER", value: "league-starter", path: "league/starter", hasDetail: true },
  LEAGUE_DECKS: {
    name: "LEAGUE_DECKS",
    value: "league-decks",
    path: "league/decks",
    hasDetail: true,
  },
} as const;

export type CareerSection = (typeof CareerSection)[keyof typeof CareerSection]["value"];
