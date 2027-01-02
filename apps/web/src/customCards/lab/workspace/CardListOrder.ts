export const CardListOrder = {
  NUMBER: { name: "NUMBER", value: "number" },
  NAME: { name: "NAME", value: "name" },
  COLOR: { name: "COLOR", value: "color" },
  LEVEL: { name: "LEVEL", value: "level" },
  KIND: { name: "KIND", value: "kind" },
} as const;

export type CardListOrder = (typeof CardListOrder)[keyof typeof CardListOrder]["value"];
