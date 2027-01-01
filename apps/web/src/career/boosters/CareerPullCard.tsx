import type { CSSProperties } from "react";
import type { CareerPull } from "@/career/boosters/CareerPull";
import { getCareerRarityColor } from "@/career/boosters/getCareerRarityColor";
import { isCareerSpecialPull } from "@/career/boosters/isCareerSpecialPull";
import { CareerFoilCard } from "@/career/foil/CareerFoilCard";
import { getCareerRarityKey } from "@/career/getCareerRarityKey";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const ALTERNATE_COLOR = "#ff6fd8";

type Props = { pull: CareerPull; landing: number; onOpen: () => void };

export function CareerPullCard({ pull, landing, onOpen }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { cardId, artId, rarity, copies, isNew, isAlternate } = pull;
  const color = isAlternate ? ALTERNATE_COLOR : getCareerRarityColor(rarity);
  const facts = [
    getCardName(cardId),
    cardId,
    t(getCareerRarityKey(rarity)),
    isAlternate ? t("packOpening.alternateArt") : undefined,
    isNew ? t("career.opening.newCard") : undefined,
    copies > 1 ? `×${copies}` : undefined,
  ];

  return (
    <li
      className="career-pull"
      data-alternate={isAlternate || undefined}
      data-special={isCareerSpecialPull(pull) || undefined}
      style={{ "--landing": landing, "--rarity": color } as CSSProperties}
    >
      <button
        type="button"
        data-pad="details"
        aria-haspopup="dialog"
        aria-label={facts.filter(Boolean).join(", ")}
        onClick={() => {
          playSound("nav");
          onOpen();
        }}
      >
        <span className="career-pull__tabs">
          {isNew ? <span className="career-pull__new">{t("career.opening.newTag")}</span> : null}
          <span className="career-pull__rarity">{isAlternate ? t("career.opening.alternateTag") : rarity}</span>
        </span>
        <span className="career-pull__card">
          <CareerFoilCard cardId={cardId} artId={artId} order={landing} />
        </span>
        {copies > 1 ? <span className="career-pull__copies">×{copies}</span> : null}
      </button>
    </li>
  );
}
