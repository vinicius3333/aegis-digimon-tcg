export const PerkKind = {
  MAIN: { name: "MAIN", value: "main" },
  COMEBACK: { name: "COMEBACK", value: "comeback" },
  LEGENDARY: { name: "LEGENDARY", value: "legendary" },
  ANOMALY: { name: "ANOMALY", value: "anomaly" },
} as const;

export type PerkKind = (typeof PerkKind)[keyof typeof PerkKind]["value"];
