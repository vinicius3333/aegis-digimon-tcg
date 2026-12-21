import { DeckListLayout } from "@/screens/deckListLayout/DeckListLayout";

export const DECK_LIST_LAYOUT_STORAGE_KEY = "aegis:deckListLayout";

function readDeckListLayout(): DeckListLayout {
  try {
    const stored = localStorage.getItem(DECK_LIST_LAYOUT_STORAGE_KEY);
    return Object.values(DeckListLayout).find((layout) => layout.value === stored)?.value ?? DeckListLayout.ROWS.value;
  } catch {
    return DeckListLayout.ROWS.value;
  }
}

export const deckListLayoutStore = {
  layout: readDeckListLayout(),
  listeners: new Set<() => void>(),
};
