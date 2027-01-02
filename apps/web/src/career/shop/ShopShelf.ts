export const ShopShelf = {
  BOOSTERS: { name: "BOOSTERS", value: "boosters" },
  STARTERS: { name: "STARTERS", value: "starters" },
} as const;

export type ShopShelf = (typeof ShopShelf)[keyof typeof ShopShelf]["value"];
