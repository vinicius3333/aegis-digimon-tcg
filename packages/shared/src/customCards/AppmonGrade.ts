export const AppmonGrade = {
  STANDARD: { name: "STANDARD", value: "Stnd." },
  SUPER: { name: "SUPER", value: "Sup." },
  ULTIMATE: { name: "ULTIMATE", value: "Ult." },
  GOD: { name: "GOD", value: "God" },
} as const;

export type AppmonGrade = (typeof AppmonGrade)[keyof typeof AppmonGrade]["value"];
