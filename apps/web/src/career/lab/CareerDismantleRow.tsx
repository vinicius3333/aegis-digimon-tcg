import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerStepper } from "@/career/CareerStepper";
import type { CareerDismantleCard } from "@/career/lab/listCareerDismantleCards";
import { HudAmount } from "@/career/shell/HudAmount";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  entry: CareerDismantleCard;
  amount: number;
  selectedCopies: number;
  busy: boolean;
  onChange: (amount: number) => void;
  onOpen?: () => void;
};

export function CareerDismantleRow({ entry, amount, selectedCopies, busy, onChange, onOpen }: Props) {
  const { t, locale } = useTranslation();
  const { card, printingId, owned, free, value } = entry;
  const name = useTranslatedCardName()(card.cardId);
  const isAlternate = printingId !== card.cardId;
  const maximum = Math.min(owned, free - selectedCopies + amount);
  const face = <CareerCardFace cardId={card.cardId} artId={printingId} decorative />;
  const price = (value * (onOpen ? 1 : amount)).toLocaleString(locale);
  return (
    <li className="career-scrap-card" data-picked={amount > 0 || undefined} data-alternate={isAlternate || undefined}>
      {onOpen ? (
        <button
          type="button"
          data-pad="details"
          aria-label={`${t("deck.cardDetails")} · ${name} ${printingId}`}
          aria-haspopup="dialog"
          onClick={onOpen}
        >
          {face}
        </button>
      ) : (
        face
      )}
      <div className="career-scrap-card__info">
        <strong title={name}>{name}</strong>
        <small>
          {printingId} · {card.rarity}
        </small>
        <div>
          {isAlternate ? <b>AA ×{careerEconomy.alternateArtMultiplier}</b> : null}
          <HudAmount icon="data" size={17} value={`+${price}`} label={t("career.data", { count: price })} />
        </div>
        <small data-last={amount === owned || undefined}>
          {onOpen
            ? t("career.lab.available", { free: maximum, owned })
            : t("career.lab.remaining", { count: owned - amount })}
        </small>
      </div>
      {free > 0 ? (
        <CareerStepper
          label={`${name} ${printingId}`}
          minimum={0}
          maximum={maximum}
          value={amount}
          disabled={busy}
          onChange={onChange}
        />
      ) : (
        <span className="career-scrap-card__locked">
          <HudIcon name="lock" size={20} />
          {t("career.lab.inDeck")}
        </span>
      )}
    </li>
  );
}
