export const LabDesk = {
  CREATE: { name: "CREATE", value: "create" },
  TAKE_APART: { name: "TAKE_APART", value: "take-apart" },
} as const;

export type LabDesk = (typeof LabDesk)[keyof typeof LabDesk]["value"];
