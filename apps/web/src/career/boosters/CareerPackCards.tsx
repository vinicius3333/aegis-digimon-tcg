import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { careerCardRarities } from "@/career/boosters/careerCardRarities";
import { useState, type CSSProperties } from "react";
import { CareerPackSort } from "@/career/boosters/CareerPackSort";
import { sortCareerPackCards } from "@/career/boosters/sortCareerPackCards";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import { CareerFoilCard } from "@/career/foil/CareerFoilCard";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/boosters/packCards.css";

const THREE_COLUMNS = { columns: 3, rows: 4 };
const FOUR_COLUMNS = { columns: 4, rows: 3 };
const SIX_COLUMNS = { columns: 6, rows: 2 };

type GridSize = { columns: number; rows: number };

type Props = {
  cards: readonly PackCard[];
  deckCounts?: CareerCounts;
  newCardIds?: ReadonlySet<string>;
  owned: CareerCounts;
};

export function CareerPackCards({ cards, newCardIds, owned, deckCounts }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [openCard, setOpenCard] = useState<PackCard>();

  const isOpening = newCardIds !== undefined;
  const isPackOpening = isOpening && !deckCounts;
  const [filters, setFilters] = useState<CareerCardFilters>({
    query: "",
    show: CareerCardFilter.ALL.value,
    color: "",
    set: "",
  });
  const [order, setOrder] = useState<CareerPackSort>(
    isOpening ? CareerPackSort.ORIGINAL.value : CareerPackSort.NUMBER.value,
  );
  const orders = Object.values(CareerPackSort).filter(
    ({ value }) => isOpening || value !== CareerPackSort.ORIGINAL.value,
  );
  const rarities = careerCardRarities.filter((value) => cards.some((card) => card.rarity === value));
  const counted = filterCareerCards({ cards, owned, filters: { ...filters, color: "" }, getCardName, newCardIds });
  const filtered = filters.color
    ? counted.filter((card) => card.colors.some((color) => color === filters.color))
    : counted;
  const shown = sortCareerPackCards({ cards: filtered, order, locale, getCardName });
  function change(patch: Partial<CareerCardFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  function getRows({ columns, rows }: GridSize): number {
    return Math.min(rows, Math.ceil(shown.length / columns));
  }

  const grid = {
    "--three-column-rows": getRows(THREE_COLUMNS),
    "--four-column-rows": getRows(FOUR_COLUMNS),
    "--six-column-rows": getRows(SIX_COLUMNS),
  } as CSSProperties;
  return (
    <div className={isPackOpening ? "career-opening__summary" : "career-pack-contents"}>
      <div className="career-pack-tools">
        <span aria-live="polite">
          {shown.length}/{cards.length}
        </span>
        <CareerSearchField value={filters.query} onChange={(query) => change({ query })}>
          <CareerSelect
            label={t("library.sort")}
            value={order}
            options={orders.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
            onChange={(next) => {
              const selected = orders.find(({ value }) => value === next);
              if (selected) {
                setOrder(selected.value);
              }
            }}
          />
          <CareerCardFilterButton
            filters={filters}
            sets={[]}
            counted={counted}
            shownCount={shown.length}
            rarities={rarities}
            isOpening={isOpening}
            onChange={change}
          />
        </CareerSearchField>
      </div>
      <div className="career-pack-results">
        {shown.length === 0 ? (
          <p>{t("career.cards.empty")}</p>
        ) : (
          <ul
            className={isPackOpening ? "career-opening__cards" : "career-pack-contents__grid"}
            style={grid}
            key={[order, ...Object.values(filters)].join("|")}
          >
            {shown.map((card, index) => (
              <li key={`${card.cardId}:${index}`}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={t("packOpening.zoomCard", { name: getCardName(card.cardId), number: card.cardId })}
                  onClick={() => setOpenCard(card)}
                >
                  <CareerFoilCard cardId={card.cardId} artId={card.artId} order={index} />
                </button>
                {deckCounts ? (
                  <span className="career-pack-contents__info">
                    <b>×{deckCounts[card.cardId]}</b>
                    {newCardIds?.has(card.cardId) ? <span>{t("career.opening.newCard")}</span> : null}
                  </span>
                ) : null}
                {!isOpening && !deckCounts ? (
                  <span className="career-pack-contents__info">
                    <b>{card.rarity}</b>
                    <span>×{owned[card.cardId] ?? 0}</span>
                  </span>
                ) : null}
                {isPackOpening && newCardIds?.has(card.cardId) ? (
                  <span className="career-opening__new">{t("career.opening.newCard")}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      {openCard ? (
        <CareerCardWindow
          cardId={openCard.cardId}
          artId={openCard.artId}
          copies={owned[openCard.cardId] ?? (isOpening ? 1 : 0)}
          rarity={openCard.rarity}
          onClose={() => setOpenCard(undefined)}
        />
      ) : null}
    </div>
  );
}
