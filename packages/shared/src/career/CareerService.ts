export const CareerService = {
  MISSIONS: { name: "MISSIONS", value: "missions", foeId: "palmon" },
  ARENA: { name: "ARENA", value: "arena", foeId: "greymon" },
  LAB: { name: "LAB", value: "lab", foeId: "drimogemon" },
  STARTERS: { name: "STARTERS", value: "starters", foeId: "birdramon" },
} as const;

export type CareerService = (typeof CareerService)[keyof typeof CareerService]["value"];
