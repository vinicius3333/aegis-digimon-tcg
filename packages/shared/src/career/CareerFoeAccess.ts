export const CareerFoeAccess = {
  OPEN: { name: "OPEN", value: "open" },
  REMATCH: { name: "REMATCH", value: "rematch" },
  REGION_LOCKED: { name: "REGION_LOCKED", value: "region-locked" },
  BOSS_LOCKED: { name: "BOSS_LOCKED", value: "boss-locked" },
  ARENA_LOCKED: { name: "ARENA_LOCKED", value: "arena-locked" },
} as const;

export type CareerFoeAccess = (typeof CareerFoeAccess)[keyof typeof CareerFoeAccess]["value"];
