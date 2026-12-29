export const CareerFoeAccess = {
  OPEN: { name: "OPEN", value: "open", canPlay: true },
  REMATCH: { name: "REMATCH", value: "rematch", canPlay: true },
  REGION_LOCKED: { name: "REGION_LOCKED", value: "region-locked", canPlay: false },
  BOSS_LOCKED: { name: "BOSS_LOCKED", value: "boss-locked", canPlay: false },
  ARENA_LOCKED: { name: "ARENA_LOCKED", value: "arena-locked", canPlay: false },
} as const;

export type CareerFoeAccess = (typeof CareerFoeAccess)[keyof typeof CareerFoeAccess]["value"];
