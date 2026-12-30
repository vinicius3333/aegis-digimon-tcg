import { useId, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import type { CareerTradeCard } from "@/career/friends/CareerTradeCard";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import { HudAmount } from "@/career/shell/HudAmount";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/lab/lab.css";

const SHOWN_CARDS = 24;

type Props = {
  label: string;
  hint: string;
  cards: readonly CareerTradeCard[];
  selectedId?: string;
  onSelect: (card: CareerTradeCard) => void;
};

export function CareerTradePicker({ label, hint, cards, selectedId, onSelect }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const name = useId();
  const [limit, setLimit] = useState(SHOWN_CARDS);
  const [filters, setFilters] = useState<CareerCardFilters>({
    set: "",
    color: "",
    show: CareerCardFilter.ALL.value,
    query: "",
  });
  const definitions = cards.map(({ card }) => card);
  const counted = filterCareerCards({ cards: definitions, owned: {}, filters: { ...filters, color: "" }, getCardName });
  const matches = new Set(filterCareerCards({ cards: counted, owned: {}, filters, getCardName }));
  const filtered = cards.filter(({ card }) => matches.has(card));

  function change(patch: Partial<CareerCardFilters>) {
    setLimit(SHOWN_CARDS);
    setFilters((current) => ({ ...current, ...patch }));
  }

  return (
    <>
      <div className="career-trade-form__tools">
        <p>{hint}</p>
        <CareerSearchField value={filters.query} onChange={(query) => change({ query })}>
          <CareerCardFilterButton
            onlyOwned
            filters={filters}
            sets={[...new Set(definitions.map(({ set }) => set))]}
            counted={counted}
            shownCount={filtered.length}
            onChange={change}
          />
        </CareerSearchField>
      </div>
      <div className="career-dialog__scroll">
        {filtered.length > 0 ? (
          <fieldset className="career-create">
            <legend className="aegis-sr-only">{label}</legend>
            {filtered.slice(0, limit).map((entry) => {
              const { card, printingId, copies, value } = entry;
              const price = value.toLocaleString(locale);
              return (
                <label key={printingId}>
                  <input
                    type="radio"
                    name={name}
                    value={printingId}
                    checked={printingId === selectedId}
                    onChange={() => onSelect(entry)}
                  />
                  <CareerCardFace cardId={card.cardId} artId={printingId} decorative />
                  <span>{getCardName(card.cardId)}</span>
                  <span className="career-create__code">
                    {printingId} <b>×{copies}</b>
                  </span>
                  <small>
                    <HudAmount icon="data" size={16} value={price} label={t("career.data", { count: price })} />
                  </small>
                </label>
              );
            })}
          </fieldset>
        ) : (
          <p className="career-desk__text">
            {t(cards.length > 0 ? "career.cards.empty" : "careerFriends.trade.empty")}
          </p>
        )}
        {filtered.length > limit ? (
          <CareerButton onClick={() => setLimit(limit + SHOWN_CARDS)}>{t("ranked.deck.showMore")}</CareerButton>
        ) : null}
      </div>
    </>
  );
}
