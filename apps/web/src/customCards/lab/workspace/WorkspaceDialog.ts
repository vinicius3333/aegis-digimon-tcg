export const WorkspaceDialog = {
  CARD_IMAGES: { name: "CARD_IMAGES", value: "card_images" },
  PASTE_CARDS: { name: "PASTE_CARDS", value: "paste_cards" },
  PUBLISH: { name: "PUBLISH", value: "publish" },
  SORT_CARDS: { name: "SORT_CARDS", value: "sort_cards" },
  SHARE: { name: "SHARE", value: "share" },
} as const;

export type WorkspaceDialog = (typeof WorkspaceDialog)[keyof typeof WorkspaceDialog]["value"];
