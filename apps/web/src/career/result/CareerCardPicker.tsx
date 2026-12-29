import type { CareerCardChoice } from "@aegis/shared/career/CareerContracts";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { useId, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { getCareerRarityKey } from "@/career/getCareerRarityKey";
import { CareerButton } from "@/career/shell/CareerButton";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { choice: CareerCardChoice; busy: boolean; onChoose: (cardId: string) => void };

export function CareerCardPicker({ choice, busy, onChoose }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const name = useId();
  const [cardId, setCardId] = useState(choice.cardIds[0] ?? "");
  return (
    <div className="career-picker">
      <fieldset>
        <legend>{t("career.choice.title")}</legend>
        <div className="career-picker__cards">
          {choice.cardIds.map((id) => (
            <label key={id}>
              <input type="radio" name={name} value={id} checked={id === cardId} onChange={() => setCardId(id)} />
              <CareerCardFace cardId={id} decorative />
              <span>
                <strong>{getCardName(id)}</strong>
                <small>{t(getCareerRarityKey(getCardDefinition(id)?.rarity))}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <CareerButton isMain disabled={busy} onClick={() => onChoose(cardId)}>
        {t("career.choice.keep", { name: getCardName(cardId) })}
      </CareerButton>
    </div>
  );
}
