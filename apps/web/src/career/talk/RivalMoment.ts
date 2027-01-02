export const RivalMoment = {
  INTRO: { name: "INTRO", value: "intro" },
  HINT: { name: "HINT", value: "hint" },
  WIN: { name: "WIN", value: "win" },
  LOSS: { name: "LOSS", value: "loss" },
} as const;

export type RivalMoment = (typeof RivalMoment)[keyof typeof RivalMoment]["value"];
