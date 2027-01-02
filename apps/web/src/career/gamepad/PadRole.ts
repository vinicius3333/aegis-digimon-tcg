export const PadRole = {
  BACK: { name: "BACK", value: "back" },
  MENU: { name: "MENU", value: "menu" },
  PREVIOUS: { name: "PREVIOUS", value: "previous" },
  NEXT: { name: "NEXT", value: "next" },
  TABS: { name: "TABS", value: "tabs" },
  DETAILS: { name: "DETAILS", value: "details" },
  START: { name: "START", value: "start" },
  FOLLOW: { name: "FOLLOW", value: "follow" },
  SKIP: { name: "SKIP", value: "skip" },
} as const;

export type PadRole = (typeof PadRole)[keyof typeof PadRole]["value"];
