import { getCardDefinition } from "@aegis/shared/cards/registry";
import { useState, type CSSProperties, type ReactNode } from "react";
import { CareerCardEffects } from "@/career/cards/CareerCardEffects";
import { CareerCardZoom } from "@/career/cards/CareerCardZoom";
import { CareerFoilCard } from "@/career/foil/CareerFoilCard";
import { getCareerRarityKey } from "@/career/getCareerRarityKey";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/cards/cardWindow.css";

const OFFICIAL_PICTURE_WIDTH = 430;

type Props = {
  cardId: string;
  artId?: string;
  copies: number;
  rarity?: string;
  sources?: readonly string[];
  children?: ReactNode;
  onClose: () => void;
};

export function CareerCardWindow({
  cardId,
  artId,
  copies,
  rarity = getCardDefinition(cardId)?.rarity,
  sources = [],
  children,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [isZoomed, setIsZoomed] = useState(false);
  const [pictureWidth, setPictureWidth] = useState(OFFICIAL_PICTURE_WIDTH);
  const sharpSize = { "--picture-width": `${pictureWidth}px` } as CSSProperties;
  const facts = [
    { label: t("library.rowRarity"), values: rarity ? [t(getCareerRarityKey(rarity))] : [] },
    { label: t("career.card.copies"), values: [String(copies)] },
    { label: t("career.card.source"), values: sources },
  ];
  return (
    <CareerDialog className="career-card-window" style={sharpSize} title={getCardName(cardId)} onClose={onClose}>
      <button
        type="button"
        className="career-card-window__card"
        data-pad="start"
        aria-haspopup="dialog"
        aria-label={t("overlay.zoomCard")}
        onLoadCapture={({ target }) => {
          if (target instanceof HTMLImageElement && target.naturalWidth > 0) {
            setPictureWidth(target.naturalWidth);
          }
        }}
        onClick={() => {
          playSound("nav");
          setIsZoomed(true);
        }}
      >
        <CareerFoilCard cardId={cardId} artId={artId} />
      </button>
      <div className="career-card-window__text">
        <dl className="career-facts">
          {facts.map(({ label, values }) =>
            values.length > 0 ? (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {values.map((value) => (
                    <span key={value}>{value}</span>
                  ))}
                </dd>
              </div>
            ) : null,
          )}
        </dl>
        <CareerCardEffects cardId={cardId} artId={artId} />
      </div>
      <div className="career-card-window__actions">{children}</div>
      {isZoomed ? <CareerCardZoom cardId={cardId} artId={artId} onClose={() => setIsZoomed(false)} /> : null}
    </CareerDialog>
  );
}
