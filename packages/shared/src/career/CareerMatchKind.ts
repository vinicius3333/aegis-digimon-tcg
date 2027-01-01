export const CareerMatchKind = {
  FRIEND: { name: "FRIEND", value: "friend" },
  ROGUELIKE: { name: "ROGUELIKE", value: "roguelike" },
} as const;

export type CareerMatchKind = (typeof CareerMatchKind)[keyof typeof CareerMatchKind]["value"];
