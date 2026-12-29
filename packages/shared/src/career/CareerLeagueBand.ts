export const CareerLeagueBand = {
  BT5: { name: "BT5", value: "BT5", order: 0 },
  EX2: { name: "EX2", value: "EX2", order: 1 },
  EX4: { name: "EX4", value: "EX4", order: 2 },
  BT17: { name: "BT17", value: "BT17", order: 3 },
  STANDARD: { name: "STANDARD", value: "standard", order: 4 },
} as const;

export type CareerLeagueBand = (typeof CareerLeagueBand)[keyof typeof CareerLeagueBand]["value"];
