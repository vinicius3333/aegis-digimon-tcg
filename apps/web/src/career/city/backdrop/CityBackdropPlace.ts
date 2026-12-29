export const CityBackdropPlace = {
  ARENA: { name: "ARENA", value: "arena" },
  RANKED: { name: "RANKED", value: "ranked" },
  STANDINGS: { name: "STANDINGS", value: "standings" },
  SHOP: { name: "SHOP", value: "shop" },
  LAB: { name: "LAB", value: "lab" },
  DECKS: { name: "DECKS", value: "decks" },
  CALM: { name: "CALM", value: "calm" },
  NATIVE_FOREST: { name: "NATIVE_FOREST", value: "native-forest" },
  DRILL_TUNNEL: { name: "DRILL_TUNNEL", value: "drill-tunnel" },
  GREAT_CANYON: { name: "GREAT_CANYON", value: "great-canyon" },
  MISTY_TREES: { name: "MISTY_TREES", value: "misty-trees" },
  FACTORIAL_TOWN: { name: "FACTORIAL_TOWN", value: "factorial-town" },
  FREEZELAND: { name: "FREEZELAND", value: "freezeland" },
  GEAR_SAVANNA: { name: "GEAR_SAVANNA", value: "gear-savanna" },
  MOUNT_INFINITY: { name: "MOUNT_INFINITY", value: "mount-infinity" },
  BACK_DIMENSION: { name: "BACK_DIMENSION", value: "back-dimension" },
} as const;

export type CityBackdropPlace = (typeof CityBackdropPlace)[keyof typeof CityBackdropPlace]["value"];
