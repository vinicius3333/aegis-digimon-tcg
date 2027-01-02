export const HomeDesign = {
  HUT: { name: "HUT", value: "hut" },
  EGG: { name: "EGG", value: "egg" },
  BLOCKS: { name: "BLOCKS", value: "blocks" },
  MONITOR: { name: "MONITOR", value: "monitor" },
} as const;

export type HomeDesign = (typeof HomeDesign)[keyof typeof HomeDesign]["value"];
