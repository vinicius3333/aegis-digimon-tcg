export const ResultSort = {
  PACK_ORDER: { name: "PACK_ORDER", value: "pack-order", labelKey: "packOpening.sortPack" },
  RARITY: { name: "RARITY", value: "rarity", labelKey: "packOpening.rarity" },
  NAME: { name: "NAME", value: "name", labelKey: "packOpening.sortName" },
  NUMBER: { name: "NUMBER", value: "number", labelKey: "packOpening.sortNumber" },
} as const;

export type ResultSort = (typeof ResultSort)[keyof typeof ResultSort]["value"];
