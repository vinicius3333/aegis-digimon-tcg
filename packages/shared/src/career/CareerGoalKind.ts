export const CareerGoalKind = {
  WIN_BY_TURN: { name: "WIN_BY_TURN", value: "win-by-turn" },
  KEEP_SECURITY: { name: "KEEP_SECURITY", value: "keep-security" },
  NO_OPTIONS: { name: "NO_OPTIONS", value: "no-options" },
  NO_TAMERS: { name: "NO_TAMERS", value: "no-tamers" },
} as const;

export type CareerGoalKind = (typeof CareerGoalKind)[keyof typeof CareerGoalKind]["value"];
