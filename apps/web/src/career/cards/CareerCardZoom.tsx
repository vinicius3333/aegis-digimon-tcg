import { useId, useRef } from "react";
import { CareerFoilCard } from "@/career/foil/CareerFoilCard";
import { Dialog } from "@/design/primitives";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const DRAG_PIXELS = 10;

type Props = { cardId: string; artId?: string; onClose: () => void };

export function CareerCardZoom({ cardId, artId, onClose }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const titleId = useId();
  const pressedAt = useRef({ x: 0, y: 0 });

  function close() {
    playSound("nav");
    onClose();
  }

  return (
    <Dialog className="career-card-zoom" labelledBy={titleId} onClose={close}>
      <h2 id={titleId} className="aegis-sr-only">
        {getCardName(cardId)}
      </h2>
      <button
        type="button"
        aria-label={t("common.close")}
        onPointerDown={({ clientX, clientY }) => {
          pressedAt.current = { x: clientX, y: clientY };
        }}
        onClick={({ clientX, clientY, detail }) => {
          const { x, y } = pressedAt.current;
          if (detail === 0 || Math.hypot(clientX - x, clientY - y) < DRAG_PIXELS) {
            close();
          }
        }}
      >
        <CareerFoilCard cardId={cardId} artId={artId} />
      </button>
    </Dialog>
  );
}
