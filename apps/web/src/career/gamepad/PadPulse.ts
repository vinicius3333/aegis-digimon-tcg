export const PadPulse = {
  CONFIRM: { name: "CONFIRM", value: "confirm", duration: 45, weakMagnitude: 0.35, strongMagnitude: 0.1 },
  REWARD: { name: "REWARD", value: "reward", duration: 180, weakMagnitude: 0.55, strongMagnitude: 0.25 },
  TEAR: { name: "TEAR", value: "tear", duration: 260, weakMagnitude: 0.8, strongMagnitude: 0.5 },
  VICTORY: { name: "VICTORY", value: "victory", duration: 420, weakMagnitude: 0.7, strongMagnitude: 0.6 },
} as const;

export type PadPulse = (typeof PadPulse)[keyof typeof PadPulse]["value"];
