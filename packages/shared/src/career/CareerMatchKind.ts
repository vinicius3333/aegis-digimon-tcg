export const CareerMatchKind = {
  RANKED: { name: "RANKED", value: "ranked" },
  FRIEND: { name: "FRIEND", value: "friend" },
} as const;

export type CareerMatchKind = (typeof CareerMatchKind)[keyof typeof CareerMatchKind]["value"];
