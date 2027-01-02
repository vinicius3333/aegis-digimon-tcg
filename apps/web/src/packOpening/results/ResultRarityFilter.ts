export const ResultRarityFilter = {
  ALL: { name: "ALL", value: "all", labelKey: "packOpening.allRarities" },
  ALTERNATE_ART: { name: "ALTERNATE_ART", value: "aa", labelKey: "packOpening.alternateArt" },
} as const;

export type ResultRarityFilter = (typeof ResultRarityFilter)[keyof typeof ResultRarityFilter]["value"];
