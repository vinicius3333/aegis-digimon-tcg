import { careerEconomy } from "#shared/career/careerEconomy";

const { easyMissionBits, mediumMissionBits, hardMissionBits } = careerEconomy;

export const CareerMission = {
  FIRST_WIN: { name: "FIRST_WIN", value: "first-win", target: 1, bits: easyMissionBits },
  THREE_FIGHTS: { name: "THREE_FIGHTS", value: "three-fights", target: 3, bits: easyMissionBits },
  TWO_RIVALS: { name: "TWO_RIVALS", value: "two-rivals", target: 2, bits: easyMissionBits },
  GOAL: { name: "GOAL", value: "goal", target: 1, bits: mediumMissionBits },
  BOSS: { name: "BOSS", value: "boss", target: 1, bits: mediumMissionBits },
  QUICK_WIN: { name: "QUICK_WIN", value: "quick-win", target: 1, bits: mediumMissionBits },
  SAFE_WIN: { name: "SAFE_WIN", value: "safe-win", target: 1, bits: mediumMissionBits },
  FIVE_WINS: { name: "FIVE_WINS", value: "five-wins", target: 5, bits: hardMissionBits },
  WIN_STREAK: { name: "WIN_STREAK", value: "win-streak", target: 3, bits: hardMissionBits },
  FOUR_RIVALS: { name: "FOUR_RIVALS", value: "four-rivals", target: 4, bits: hardMissionBits },
  THREE_GOALS: { name: "THREE_GOALS", value: "three-goals", target: 3, bits: hardMissionBits },
  TWO_BOSSES: { name: "TWO_BOSSES", value: "two-bosses", target: 2, bits: hardMissionBits },
} as const;

export type CareerMission = (typeof CareerMission)[keyof typeof CareerMission]["value"];
