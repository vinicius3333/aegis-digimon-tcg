export const PerkDraftReason = {
  LEVEL: { name: "LEVEL", value: "level" },
  COMEBACK: { name: "COMEBACK", value: "comeback" },
} as const;

export type PerkDraftReason = (typeof PerkDraftReason)[keyof typeof PerkDraftReason]["value"];
