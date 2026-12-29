import type { ReactNode } from "react";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { DeckCards } from "@aegis/shared/decks/legality";
import type { SealedPull } from "@aegis/shared/sealed/SealedContracts";
import type { FilterRailSkin } from "@/screens/FilterRailSkin";

type DeckCardDetailsParams = { cardId: string; actions: ReactNode; onClose: () => void };

type DeckStripParams = { onReplace: (cards: DeckCards) => void; onMenu: (cardId: string) => void };

type DeckCardMenuParams = { cardId: string; onOpen: () => void; onClose: () => void };

export type BoundedDeckPool = {
  pulls: readonly SealedPull[];
  disabled: boolean;
  footer: ReactNode;
  primaryAction?: ReactNode;
  constructed?: {
    format: DeckFormat;
    nameLength: number;
    filterSkin: FilterRailSkin;
    notice?: ReactNode;
    renderStrip: (params: DeckStripParams) => ReactNode;
    onFull: () => void;
    missingCardIds: readonly string[];
    opensOnDeck: boolean;
    renderDetails: (params: DeckCardDetailsParams) => ReactNode;
    renderMenu: (params: DeckCardMenuParams) => ReactNode;
  };
};
