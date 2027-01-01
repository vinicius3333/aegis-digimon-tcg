export const RouletteBonus = {
  CARDS: { name: "CARDS", value: "cards" },
  MEMORY: { name: "MEMORY", value: "memory" },
  SECURITY: { name: "SECURITY", value: "security" },
} as const;

export type RouletteBonus = (typeof RouletteBonus)[keyof typeof RouletteBonus]["value"];
