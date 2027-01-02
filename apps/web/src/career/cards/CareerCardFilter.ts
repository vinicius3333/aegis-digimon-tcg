export const CareerCardFilter = {
  ALL: { name: "ALL", value: "all", labelKey: "career.cards.showAll" },
  OWNED: { name: "OWNED", value: "owned", labelKey: "career.cards.showOwned" },
  MISSING: { name: "MISSING", value: "missing", labelKey: "career.cards.showMissing" },
} as const;

export type CareerCardFilter = (typeof CareerCardFilter)[keyof typeof CareerCardFilter]["value"];
