import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { careerLoanPrefix } from "@aegis/shared/career/careerLoanPrefix";
import { useState } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { foe: CareerFoe };

export function CareerDeckUnlock({ foe }: Props) {
  const { t } = useTranslation();
  const [isChosen, setIsChosen] = useState(false);
  return (
    <div className="career-result__deck">
      <HudIcon name="decks" size={40} />
      <p role="status">
        <strong>{t("career.result.deckUnlocked", { name: foe.name })}</strong>
        {isChosen ? (
          <small>
            <HudIcon name="check" size={18} />
            {t("career.result.deckChosen")}
          </small>
        ) : null}
      </p>
      {isChosen ? null : (
        <button
          type="button"
          className="career-chip-button"
          onClick={() => {
            playSound("confirm");
            careerDeckPreference.save(careerLoanPrefix + foe.id);
            setIsChosen(true);
          }}
        >
          {t("career.result.useDeck")}
        </button>
      )}
    </div>
  );
}
