export const DeckListLayout = {
  ROWS: { name: "ROWS", value: "rows", icon: "List", labelKey: "deck.viewList" },
  CARDS: { name: "CARDS", value: "cards", icon: "LayoutGrid", labelKey: "deck.viewGrid" },
  GALLERY: { name: "GALLERY", value: "gallery", icon: "Cards", labelKey: "deck.viewGallery" },
  DETAILED: { name: "DETAILED", value: "detailed", icon: "FileText", labelKey: "deck.viewDetailed" },
  PERFORMANCE: { name: "PERFORMANCE", value: "performance", icon: "Trophy", labelKey: "deck.viewPerformance" },
} as const;

export type DeckListLayout = (typeof DeckListLayout)[keyof typeof DeckListLayout]["value"];
