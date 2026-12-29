export const HomeCareerItem = {
  RANKED: { name: "RANKED", value: "ranked", labelKey: "career.tab.league", isDefault: true },
  BOOSTERS: { name: "BOOSTERS", value: "boosters", labelKey: "career.home.boosters", isDefault: true },
  MISSION: { name: "MISSION", value: "mission", labelKey: "career.service.missions", isDefault: true },
  BALANCE: { name: "BALANCE", value: "balance", labelKey: "career.home.balance", isDefault: false },
} as const;

export type HomeCareerItem = (typeof HomeCareerItem)[keyof typeof HomeCareerItem]["value"];
