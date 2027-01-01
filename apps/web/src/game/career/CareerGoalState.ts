export const CareerGoalState = {
  ON_TRACK: { name: "ON_TRACK", value: "on-track", labelKey: "careerBattle.goal.onTrack" },
  AT_RISK: { name: "AT_RISK", value: "at-risk", labelKey: "careerBattle.goal.atRisk" },
  LOST: { name: "LOST", value: "lost", labelKey: "careerBattle.goal.lost" },
} as const;

export type CareerGoalState = (typeof CareerGoalState)[keyof typeof CareerGoalState]["value"];
