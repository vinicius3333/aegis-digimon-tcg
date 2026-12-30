export const CareerMatchOutcome = {
  WIN: { name: "WIN", value: "win" },
  LOSS: { name: "LOSS", value: "loss" },
  DRAW: { name: "DRAW", value: "draw" },
} as const;

export type CareerMatchOutcome = (typeof CareerMatchOutcome)[keyof typeof CareerMatchOutcome]["value"];
