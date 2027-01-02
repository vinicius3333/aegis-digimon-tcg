export const SplatKind = {
  LIT: { name: "LIT", value: 0 },
  GLOW: { name: "GLOW", value: 1 },
  TINT: { name: "TINT", value: 2 },
  WANDER: { name: "WANDER", value: 3 },
  RISE: { name: "RISE", value: 4 },
  FALL: { name: "FALL", value: 5 },
  BLINK: { name: "BLINK", value: 6 },
} as const;

export type SplatKind = (typeof SplatKind)[keyof typeof SplatKind]["value"];
