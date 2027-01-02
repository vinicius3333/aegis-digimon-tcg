export const CityGlow = {
  RED: { name: "RED", value: "red" },
  BLUE: { name: "BLUE", value: "blue" },
  GREEN: { name: "GREEN", value: "green" },
  AMBER: { name: "AMBER", value: "amber" },
  BUBBLE: { name: "BUBBLE", value: "bubble" },
  RING: { name: "RING", value: "ring" },
} as const;

export type CityGlow = (typeof CityGlow)[keyof typeof CityGlow]["value"];
