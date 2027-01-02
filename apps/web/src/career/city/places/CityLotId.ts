export const CityLotId = {
  SHOP: { name: "SHOP", value: "shop" },
  MISSIONS: { name: "MISSIONS", value: "missions" },
  ARENA: { name: "ARENA", value: "arena" },
  LAB: { name: "LAB", value: "lab" },
  STARTERS: { name: "STARTERS", value: "starters" },
  NATIVE_FOREST: { name: "NATIVE_FOREST", value: "native-forest" },
  DRILL_TUNNEL: { name: "DRILL_TUNNEL", value: "drill-tunnel" },
  GREAT_CANYON: { name: "GREAT_CANYON", value: "great-canyon" },
  MISTY_TREES: { name: "MISTY_TREES", value: "misty-trees" },
  FACTORIAL_TOWN: { name: "FACTORIAL_TOWN", value: "factorial-town" },
  FREEZELAND: { name: "FREEZELAND", value: "freezeland" },
  GEAR_SAVANNA: { name: "GEAR_SAVANNA", value: "gear-savanna" },
  MOUNT_INFINITY: { name: "MOUNT_INFINITY", value: "mount-infinity" },
} as const;

export type CityLotId = (typeof CityLotId)[keyof typeof CityLotId]["value"];
