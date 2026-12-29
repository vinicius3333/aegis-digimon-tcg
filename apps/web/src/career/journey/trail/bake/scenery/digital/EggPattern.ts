export const EggPattern = {
  SPOTS: { name: "SPOTS", value: "spots" },
  ZIGZAG: { name: "ZIGZAG", value: "zigzag" },
  BANDS: { name: "BANDS", value: "bands" },
} as const;

export type EggPattern = (typeof EggPattern)[keyof typeof EggPattern]["value"];
