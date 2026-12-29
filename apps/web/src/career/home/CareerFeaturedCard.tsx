import type { CareerCounts, CareerDeck } from "@aegis/shared/career/CareerContracts";
import { useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { careerFeaturedCardPreference } from "@/career/careerFeaturedCardPreference";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { deck: CareerDeck | undefined; owned: CareerCounts };

export function CareerFeaturedCard({ deck, owned }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [isChoosing, setIsChoosing] = useState(false);
  const [chosenId, setChosenId] = useState(careerFeaturedCardPreference.read);
  const deckCards = [...new Set(deck?.mainDeck ?? [])];
  const isChosenOwned = chosenId !== undefined && (owned[chosenId] ?? 0) > 0;
  const cardId = isChosenOwned ? chosenId : getCareerAceCardId({ cardIds: deckCards });

  function choose(nextId: string) {
    playSound("nav");
    careerFeaturedCardPreference.save(nextId);
    setChosenId(nextId);
    setIsChoosing(false);
  }

  if (!cardId) {
    return <div className="career-featured" />;
  }
  return (
    <div className="career-featured">
      <button
        type="button"
        className="career-holder"
        aria-haspopup="dialog"
        aria-label={`${t("career.choice.title")}: ${getCardName(cardId)}`}
        onClick={() => {
          playSound("nav");
          setIsChoosing(true);
        }}
      >
        <span className="career-holder__stand">
          <CareerCardFace key={cardId} cardId={cardId} decorative />
          <i className="career-sheen" />
          <img src="/career-hud/holder.webp" alt="" width={680} height={850} draggable={false} />
        </span>
      </button>
      {isChoosing ? (
        <CareerDialog
          className="career-featured-menu"
          title={t("career.choice.title")}
          onClose={() => setIsChoosing(false)}
        >
          <ul onKeyDown={moveMenuFocus}>
            {deckCards.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === cardId}
                  aria-label={getCardName(id)}
                  onClick={() => choose(id)}
                >
                  <CareerCardFace cardId={id} decorative />
                </button>
              </li>
            ))}
          </ul>
        </CareerDialog>
      ) : null}
    </div>
  );
}
