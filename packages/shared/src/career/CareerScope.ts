export const CareerScope = {
  JOURNEY: { name: "JOURNEY", value: "journey" },
  LEAGUE: { name: "LEAGUE", value: "league" },
} as const;

export type CareerScope = (typeof CareerScope)[keyof typeof CareerScope]["value"];
