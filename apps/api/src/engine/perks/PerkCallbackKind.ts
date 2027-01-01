export const PerkCallbackKind = {
  PLAY_COST_MATCH: { name: "PLAY_COST_MATCH", value: "perk-play-cost-match" },
  DIGIVOLVE_COST_MATCH: { name: "DIGIVOLVE_COST_MATCH", value: "perk-digivolve-cost-match" },
} as const;

export type PerkCallbackKind = (typeof PerkCallbackKind)[keyof typeof PerkCallbackKind]["value"];
