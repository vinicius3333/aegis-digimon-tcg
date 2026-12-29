export const CareerDeckOrder = {
  NEWEST: { name: "NEWEST", value: "newest", titleKey: "career.decks.sortNewest" },
  OWNED: { name: "OWNED", value: "owned", titleKey: "career.decks.sortOwned" },
} as const;

export type CareerDeckOrder = (typeof CareerDeckOrder)[keyof typeof CareerDeckOrder]["value"];
