import { CoverThumb } from "@/design/cards";
import { displayCoverArt, displayCoverCard, type DeckListing } from "@/game/decks";
import { useTranslation } from "@/i18n/useTranslation";

type Params = {
  decks: readonly DeckListing[];
  activeDeckId: string;
  onEdit: (deck: DeckListing) => void;
};

export function DeckGallery({ decks, activeDeckId, onEdit }: Params) {
  const { t } = useTranslation();
  return (
    <ul className="deck-gallery" aria-labelledby="deck-list-saved-title">
      {decks.map((deck) => (
        <li key={deck.id} className={`deck-gallery__tile${deck.id === activeDeckId ? " is-active" : ""}`}>
          <button
            type="button"
            className="deck-gallery__open"
            aria-label={`${t("common.edit")}: ${deck.name}`}
            onClick={() => onEdit(deck)}
          >
            <span className="deck-gallery__cover">
              <CoverThumb
                key={displayCoverCard(deck)}
                coverCardId={displayCoverCard(deck)}
                artId={displayCoverArt(deck)}
                sigilColor={deck.color}
                sigilSize={72}
              />
            </span>
          </button>
          <h3 className="deck-gallery__name">{deck.name}</h3>
        </li>
      ))}
    </ul>
  );
}
