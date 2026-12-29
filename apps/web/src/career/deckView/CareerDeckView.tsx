import type { CareerDeck } from "@aegis/shared/career/CareerContracts";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import { useState, type ReactNode } from "react";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { DeckEditor } from "@/screens/DeckEditor";
import "@/career/decks/deckLook.css";
import "@/career/deckView/deckView.css";

type Props = {
  title: string;
  line?: string;
  deck: Pick<CareerDeck, "name" | "mainDeck" | "eggDeck"> | undefined;
  format?: DeckFormat;
  status?: ReactNode;
  children?: ReactNode;
  onClose: () => void;
};

export function CareerDeckView({ title, line, deck, format = "standard", status, children, onClose }: Props) {
  return (
    <CareerDialog title={title} className="career-deck-view" onClose={onClose}>
      {line ? <p className="career-deck-view__line">{line}</p> : null}
      <div className="career-deck-view__deck">
        {deck ? <DeckContent key={deck.name} deck={deck} format={format} /> : status}
      </div>
      {children ? <footer>{children}</footer> : null}
    </CareerDialog>
  );
}

type ContentProps = { deck: NonNullable<Props["deck"]>; format: DeckFormat };

function DeckContent({ deck, format }: ContentProps) {
  const [listing] = useState(() =>
    createCareerDeckListing({ deck: { ...deck, id: "career-deck-view", updatedAt: 0 }, format }),
  );
  return (
    <DeckEditor isReadOnly deck={listing} onSave={() => undefined} onClose={() => undefined} onNav={() => undefined} />
  );
}
