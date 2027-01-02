export const TrailStopState = {
  BEATEN: { name: "BEATEN", value: "beaten", isFaceUp: true },
  CURRENT: { name: "CURRENT", value: "current", isFaceUp: true },
  OPEN: { name: "OPEN", value: "open", isFaceUp: true },
  LOCKED: { name: "LOCKED", value: "locked", isFaceUp: false },
} as const;

export type TrailStopState = (typeof TrailStopState)[keyof typeof TrailStopState]["value"];
