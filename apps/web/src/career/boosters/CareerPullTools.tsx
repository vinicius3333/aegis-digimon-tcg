import type { CardDefinition } from "@aegis/shared/cards/types";
import { useState } from "react";
import { CareerPackSort } from "@/career/boosters/CareerPackSort";
import { CareerCardFilterFields } from "@/career/cards/CareerCardFilterFields";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { HudIcon } from "@/career/shell/HudIcon";
import { Field } from "@/design/primitives";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

const orders = Object.values(CareerPackSort).filter(({ value }) => value !== CareerPackSort.ORIGINAL.value);

type Props = {
  order: CareerPackSort;
  filters: CareerCardFilters;
  counted: readonly CardDefinition[];
  rarities: readonly string[];
  shownCount: number;
  onOrder: (order: CareerPackSort) => void;
  onFilter: (patch: Partial<CareerCardFilters>) => void;
};

export function CareerPullTools({ order, filters, counted, rarities, shownCount, onOrder, onFilter }: Props) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { query, rarity, color, onlyNew } = filters;
  const activeCount = [query, rarity, color, onlyNew].filter(Boolean).length;
  const label = t("career.opening.tools");
  const close = () => setIsOpen(false);

  return (
    <>
      <button
        type="button"
        className="career-results__tools"
        aria-label={activeCount > 0 ? `${label} (${activeCount})` : label}
        aria-haspopup="dialog"
        onClick={() => {
          playSound("nav");
          setIsOpen(true);
        }}
      >
        <HudIcon name="filter" size={24} />
        {activeCount > 0 ? <span className="career-count">{activeCount}</span> : null}
      </button>
      {isOpen ? (
        <CareerDialog className="career-card-filter" title={label} onClose={close}>
          <div className="aegis-field">
            <span className="aegis-field__label" aria-hidden="true">
              {t("library.sort")}
            </span>
            <CareerSelect
              label={t("library.sort")}
              value={order}
              options={orders.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
              onChange={(next) => {
                const selected = orders.find(({ value }) => value === next);
                if (selected) {
                  onOrder(selected.value);
                }
              }}
            />
          </div>
          <Field
            type="search"
            label={t("career.lab.search")}
            value={query}
            onChange={(event) => onFilter({ query: event.target.value })}
          />
          <CareerCardFilterFields
            isOpening
            filters={filters}
            sets={[]}
            counted={counted}
            rarities={rarities}
            onChange={onFilter}
          />
          <CareerButton isMain onClick={close}>
            {t("mobile.applyFilters", { count: shownCount })}
          </CareerButton>
        </CareerDialog>
      ) : null}
    </>
  );
}
