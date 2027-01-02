import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { useId, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import type { CareerTradeCard } from "@/career/friends/CareerTradeCard";
import { TradeWish } from "@/career/friends/TradeWish";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import { HudAmount } from "@/career/shell/HudAmount";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/lab/lab.css";

const SHOWN_CARDS = 24;

type Props = {
  label: string;
  balance: string;
  isFair: boolean;
  cards: readonly CareerTradeCard[];
  blocked: readonly CareerTradeCard[];
  blockedReason: string;
  owned: CareerCounts;
  deckNeeds?: ReadonlySet<string>;
  selectedId?: string;
  onSelect: (card: CareerTradeCard) => void;
};

export function CareerTradePicker({
  label,
  balance,
  isFair,
  cards,
  blocked,
  blockedReason,
  owned,
  deckNeeds,
  selectedId,
  onSelect,
}: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const name = useId();
  const [limit, setLimit] = useState(SHOWN_CARDS);
  const [wish, setWish] = useState<TradeWish>();
  const [filters, setFilters] = useState<CareerCardFilters>({
    set: "",
    color: "",
    show: CareerCardFilter.ALL.value,
    query: "",
  });
  const isWished = {
    [TradeWish.MISSING.value]: (cardId: string) => !owned[cardId],
    [TradeWish.DECKS.value]: (cardId: string) => deckNeeds?.has(cardId) === true,
  };
  const definitions = [...cards, ...blocked]
    .map(({ card }) => card)
    .filter(({ cardId }) => !wish || isWished[wish](cardId));
  const counted = filterCareerCards({ cards: definitions, owned: {}, filters: { ...filters, color: "" }, getCardName });
  const matches = new Set(filterCareerCards({ cards: counted, owned: {}, filters, getCardName }));
  const filtered = cards.filter(({ card }) => matches.has(card));
  const refused = blocked.filter(({ card }) => matches.has(card));
  const shown = filtered.slice(0, limit);
  const shownRefused = refused.slice(0, limit - shown.length);
  const emptyKey = cards.length + blocked.length > 0 ? "career.cards.empty" : "careerFriends.trade.empty";

  function change(patch: Partial<CareerCardFilters>) {
    setLimit(SHOWN_CARDS);
    setFilters((current) => ({ ...current, ...patch }));
  }

  function renderCard(entry: CareerTradeCard) {
    const { card, printingId, copies, value } = entry;
    const price = value.toLocaleString(locale);
    const ownedCount = owned[card.cardId] ?? 0;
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
        <span className="career-trade-form__owned" data-missing={ownedCount === 0 || undefined}>
          {ownedCount === 0
            ? t("careerFriends.trade.youMiss")
            : t("careerFriends.trade.youHave", { count: ownedCount })}
        </span>
        {deckNeeds?.has(card.cardId) ? (
          <span className="career-trade-form__needed">{t("careerFriends.trade.showDecks")}</span>
        ) : null}
      </label>
    );
  }

  return (
    <>
      <div className="career-trade-form__tools">
        <p data-fair={isFair || undefined} role="status">
          {balance}
        </p>
        {deckNeeds ? (
          <div className="career-trade-form__wishes">
            {Object.values(TradeWish).map(({ value, labelKey }) => (
              <button
                key={value}
                type="button"
                className="career-chip-button"
                aria-pressed={wish === value}
                onClick={() => {
                  playSound("nav");
                  setLimit(SHOWN_CARDS);
                  setWish(wish === value ? undefined : value);
                }}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
        ) : null}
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
        {shown.length > 0 ? (
          <fieldset className="career-create">
            <legend className="aegis-sr-only">{label}</legend>
            {shown.map(renderCard)}
          </fieldset>
        ) : null}
        {shownRefused.length > 0 ? (
          <fieldset className="career-create" disabled>
            <legend className="career-trade-form__refused">{blockedReason}</legend>
            {shownRefused.map(renderCard)}
          </fieldset>
        ) : null}
        {matches.size === 0 ? <p className="career-desk__text">{t(emptyKey)}</p> : null}
        {filtered.length + refused.length > limit ? (
          <CareerButton onClick={() => setLimit(limit + SHOWN_CARDS)}>{t("ranked.deck.showMore")}</CareerButton>
        ) : null}
      </div>
    </>
  );
}
