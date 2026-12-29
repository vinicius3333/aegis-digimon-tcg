export const ResultGrouping = {
  PACK: { name: "PACK", value: "pack", labelKey: "packOpening.groupPack" },
  RARITY: { name: "RARITY", value: "rarity", labelKey: "packOpening.rarity" },
  NONE: { name: "NONE", value: "none", labelKey: "packOpening.groupNone" },
} as const;

export type ResultGrouping = (typeof ResultGrouping)[keyof typeof ResultGrouping]["value"];
