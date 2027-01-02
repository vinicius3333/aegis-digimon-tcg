export const CityMotion = {
  FLAG: { name: "FLAG", value: "flag" },
  BOB: { name: "BOB", value: "bob" },
  STILL: { name: "STILL", value: "still" },
} as const;

export type CityMotion = (typeof CityMotion)[keyof typeof CityMotion]["value"];
