export const CareerMission = {
  FIRST_WIN: { name: "FIRST_WIN", value: "first-win", target: 1 },
  THREE_WINS: { name: "THREE_WINS", value: "three-wins", target: 3 },
  GOAL: { name: "GOAL", value: "goal", target: 1 },
} as const;

export type CareerMission = (typeof CareerMission)[keyof typeof CareerMission]["value"];
