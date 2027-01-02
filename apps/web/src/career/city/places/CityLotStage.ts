export const CityLotStage = {
  PLAIN: { name: "PLAIN", value: "plain" },
  BUILT: { name: "BUILT", value: "built" },
  GROWN: { name: "GROWN", value: "grown" },
} as const;

export type CityLotStage = (typeof CityLotStage)[keyof typeof CityLotStage]["value"];
