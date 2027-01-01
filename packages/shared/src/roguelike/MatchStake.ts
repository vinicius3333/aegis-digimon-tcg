export const MatchStake = {
  FULL: { name: "FULL", value: "full" },
  BOT: { name: "BOT", value: "bot" },
  NONE: { name: "NONE", value: "none" },
} as const;

export type MatchStake = (typeof MatchStake)[keyof typeof MatchStake]["value"];
