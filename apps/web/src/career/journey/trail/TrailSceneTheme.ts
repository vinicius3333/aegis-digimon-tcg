import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export const TrailSceneTheme = {
  DAY: {
    name: "DAY",
    value: "day",
    rimOpen: "#fff1c9",
    rimLocked: "#59607d",
    starAmount: 0,
    lampLight: [1, 0.86, 0.58] as TrailVector,
    lampStrength: 0.18,
    cardLight: 1,
  },
  DUSK: {
    name: "DUSK",
    value: "dusk",
    rimOpen: "#ffe3a6",
    rimLocked: "#2f3562",
    starAmount: 1,
    lampLight: [1, 0.72, 0.38] as TrailVector,
    lampStrength: 0.95,
    cardLight: 0.94,
  },
} as const;

export type TrailSceneTheme = (typeof TrailSceneTheme)[keyof typeof TrailSceneTheme]["value"];

export type TrailSceneThemeEntry = (typeof TrailSceneTheme)[keyof typeof TrailSceneTheme];
