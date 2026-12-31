export const CardPlace = {
  HAND: { name: "HAND", value: "hand" },
  MAIN: { name: "MAIN", value: "main" },
  RESOLVING: { name: "RESOLVING", value: "resolving" },
  TRASH: { name: "TRASH", value: "trash" },
} as const;

export type CardPlace = (typeof CardPlace)[keyof typeof CardPlace]["value"];
