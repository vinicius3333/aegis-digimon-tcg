export const CareerDeckProblem = {
  MISSING_CARDS: { name: "MISSING_CARDS", value: "missing-cards" },
  WRONG_SIZE: { name: "WRONG_SIZE", value: "wrong-size" },
  OUTSIDE_POOL: { name: "OUTSIDE_POOL", value: "outside-pool" },
  BANNED: { name: "BANNED", value: "banned" },
} as const;

export type CareerDeckProblem = (typeof CareerDeckProblem)[keyof typeof CareerDeckProblem]["value"];
