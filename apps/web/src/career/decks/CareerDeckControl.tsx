import { CareerCardFace } from "@/career/CareerCardFace";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/decks/deckControl.css";

type Props = {
  name: string;
  cardId: string | undefined;
  artId?: string;
  problem?: string;
  onChange: () => void;
};

export function CareerDeckControl({ name, cardId, artId, problem, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <section className="career-window career-deck-control" aria-label={t("career.fight.deck")}>
      {cardId ? (
        <CareerCardFace key={cardId} cardId={cardId} artId={artId} decorative />
      ) : (
        <HudIcon name="decks" size={40} />
      )}
      <div>
        <small>{t("career.fight.deck")}</small>
        <strong>{name}</strong>
      </div>
      <button
        type="button"
        className="career-chip-button career-deck-control__change"
        data-problem={problem ? true : undefined}
        aria-haspopup="dialog"
        aria-label={`${t("career.fight.change")}. ${name}`}
        onClick={() => {
          playSound("nav");
          onChange();
        }}
      >
        {t("career.deck.change")}
      </button>
      {problem ? (
        <p role="status">
          <HudIcon name="alert" size={22} />
          {problem}
        </p>
      ) : null}
    </section>
  );
}
