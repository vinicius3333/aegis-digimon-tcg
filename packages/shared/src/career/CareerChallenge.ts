export const CareerChallenge = {
  STARS: {
    name: "STARS",
    value: "stars",
    tiers: [
      { target: 5, bits: 500, packs: 0 },
      { target: 15, bits: 1000, packs: 1 },
      { target: 30, bits: 1500, packs: 2 },
      { target: 42, bits: 3000, packs: 4 },
    ],
  },
  COLLECTION: {
    name: "COLLECTION",
    value: "collection",
    tiers: [
      { target: 100, bits: 500, packs: 0 },
      { target: 300, bits: 1000, packs: 1 },
      { target: 700, bits: 1500, packs: 2 },
      { target: 1500, bits: 3000, packs: 4 },
    ],
  },
  PLAYER_WINS: {
    name: "PLAYER_WINS",
    value: "player-wins",
    tiers: [
      { target: 1, bits: 500, packs: 0 },
      { target: 5, bits: 1000, packs: 1 },
      { target: 15, bits: 1500, packs: 2 },
      { target: 40, bits: 3000, packs: 4 },
    ],
  },
} as const;

export type CareerChallenge = (typeof CareerChallenge)[keyof typeof CareerChallenge]["value"];
