import { getCareerDeckOwnership } from "@/career/decks/getCareerDeckOwnership";
import type { CareerCollection, CareerDeck } from "@aegis/shared/career/CareerContracts";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDeckCard } from "@/career/decks/CareerDeckCard";
import { CareerDeckTabs } from "@/career/decks/CareerDeckTabs";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import { getCareerFormatLabel } from "@/career/getCareerFormatLabel";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { dominantColor } from "@/game/decks";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { MAIN_TARGET } from "@/screens/deckCounts";

type Props = {
  image: string;
  collection: CareerCollection;
  activeDeckId: string | undefined;
  journeyDecks: readonly CareerDeck[];
  getFormat: (deck: CareerDeck) => DeckFormat;
  onOpen: (deckId: string) => void;
  onCreate: () => void;
  onNavigate?: (route: CareerRoute) => void;
};

export function CareerDeckList({
  image,
  collection,
  journeyDecks,
  activeDeckId,
  getFormat,
  onOpen,
  onCreate,
  onNavigate,
}: Props) {
  const { t } = useTranslation();
  return (
    <CareerPanelScene image={image} label={t("career.decks.title")}>
      {onNavigate ? <CareerDeckTabs current={CareerSection.DECKS.value} onNavigate={onNavigate} /> : null}
      <ul className="career-deck-cards career-desk__scroll">
        {collection.decks.map((deck) => (
          <li key={deck.id}>
            <DeckEntry
              deck={deck}
              collection={collection}
              format={getFormat(deck)}
              isActive={deck.id === activeDeckId}
              onOpen={() => onOpen(deck.id)}
            />
          </li>
        ))}
        <li data-new>
          <button
            type="button"
            className="career-deck-card"
            data-new
            onClick={() => {
              playSound("nav");
              onCreate();
            }}
          >
            <b aria-hidden="true">+</b>
            <strong>{t("career.decks.new")}</strong>
          </button>
        </li>
        {journeyDecks.length > 0 ? (
          <li className="career-deck-cards__title">
            <h3>{t("career.league.copyJourney")}</h3>
          </li>
        ) : null}
        {journeyDecks.map((deck) => (
          <li key={deck.id}>
            <DeckEntry
              deck={deck}
              collection={collection}
              format={getFormat(deck)}
              isActive={false}
              ownedLabel={getCareerDeckOwnership({ deck, owned: collection.cards }).ownedLabel}
              onOpen={() => onOpen(deck.id)}
            />
          </li>
        ))}
      </ul>
    </CareerPanelScene>
  );
}

type EntryProps = {
  deck: CareerDeck;
  collection: CareerCollection;
  format: DeckFormat;
  isActive: boolean;
  ownedLabel?: string;
  onOpen: () => void;
};

function DeckEntry({ deck, collection, format, isActive, ownedLabel, onOpen }: EntryProps) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const problem = getCareerDeckProblemText({ deck, owned: collection.cards, format, t, getCardName });
  return (
    <CareerDeckCard
      cardId={getCareerAceCardId({ cardIds: deck.mainDeck })}
      name={deck.name}
      color={dominantColor(deck.mainDeck)}
      chips={
        <>
          <span className="career-badge" data-tone={problem ? "warning" : undefined}>
            {problem ? <HudIcon name="alert" size={18} /> : null}
            {ownedLabel ?? `${deck.mainDeck.length}/${MAIN_TARGET}`}
          </span>
          <span className="career-badge">{getCareerFormatLabel({ format, t })}</span>
        </>
      }
      onOpen={onOpen}
    >
      {problem ? <span className="aegis-sr-only">{problem}</span> : null}
      {isActive ? <span className="career-deck-card__ribbon">{t("career.decks.active")}</span> : null}
    </CareerDeckCard>
  );
}
