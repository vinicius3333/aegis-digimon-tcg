import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import { CareerCardFace } from "@/career/CareerCardFace";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { label: string; printingId?: string; isCurrent?: boolean; onClick: () => void };

export function CareerTradeSlot({ label, printingId, isCurrent, onClick }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const cardId = printingId && getCareerBaseCardId(printingId);
  return (
    <button
      type="button"
      className="career-option career-trade-slot"
      aria-pressed={isCurrent}
      aria-haspopup={isCurrent === undefined ? "dialog" : undefined}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      {cardId ? <CareerCardFace cardId={cardId} artId={printingId} decorative /> : <HudIcon name="card" size={40} />}
      <span>
        <small>{label}</small>
        <strong>{cardId ? getCardName(cardId) : t("careerFriends.trade.choose")}</strong>
        {printingId ? <small>{printingId}</small> : null}
      </span>
    </button>
  );
}
