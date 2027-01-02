export const CareerCardCost = {
  COMMON: { name: "COMMON", value: "C", data: 40 },
  UNCOMMON: { name: "UNCOMMON", value: "U", data: 80 },
  RARE: { name: "RARE", value: "R", data: 200 },
  PROMO: { name: "PROMO", value: "P", data: 200 },
  SUPER_RARE: { name: "SUPER_RARE", value: "SR", data: 800 },
  ULTRA_RARE: { name: "ULTRA_RARE", value: "UR", data: 1600 },
  SECRET_RARE: { name: "SECRET_RARE", value: "SEC", data: 2400 },
} as const;

export type CareerCardCost = (typeof CareerCardCost)[keyof typeof CareerCardCost]["value"];
