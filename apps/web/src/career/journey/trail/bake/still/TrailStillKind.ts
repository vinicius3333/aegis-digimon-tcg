export const TrailStillKind = {
  WIDE: { name: "WIDE", value: "wide" },
  TALL: { name: "TALL", value: "tall" },
  TILE: { name: "TILE", value: "tile" },
} as const;

export type TrailStillKind = (typeof TrailStillKind)[keyof typeof TrailStillKind]["value"];
