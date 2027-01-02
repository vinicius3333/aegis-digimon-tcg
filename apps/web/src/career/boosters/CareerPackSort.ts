export const CareerPackSort = {
  ORIGINAL: { name: "ORIGINAL", value: "original", labelKey: "career.cards.original" },
  NUMBER: { name: "NUMBER", value: "number", labelKey: "career.cards.number" },
  RARITY: { name: "RARITY", value: "rarity", labelKey: "library.rarity" },
  NAME: { name: "NAME", value: "name", labelKey: "career.cards.name" },
  COLOR: { name: "COLOR", value: "color", labelKey: "career.cards.color" },
  LEVEL: { name: "LEVEL", value: "level", labelKey: "library.level" },
  COST: { name: "COST", value: "cost", labelKey: "library.playCost" },
} as const;

export type CareerPackSort = (typeof CareerPackSort)[keyof typeof CareerPackSort]["value"];
