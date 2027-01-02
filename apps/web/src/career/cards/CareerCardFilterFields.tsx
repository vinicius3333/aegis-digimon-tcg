import type { CardDefinition } from "@aegis/shared/cards/types";
import type { CSSProperties } from "react";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import type { CareerCardFilterProps } from "@/career/cards/CareerCardFilterProps";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { COLOR_KEYS, COLORS } from "@/design/theme";
import { useTranslation } from "@/i18n/useTranslation";
import { getCareerRarityKey } from "@/career/getCareerRarityKey";
import "@/career/cards/cardFilter.css";

export function CareerCardFilterFields({
  filters,
  sets,
  counted,
  onChange,
  rarities,
  isOpening,
  onlyOwned,
}: CareerCardFilterProps) {
  const { t } = useTranslation();
  return (
    <>
      {rarities ? (
        <CareerSelect
          label={t("library.rarity")}
          value={filters.rarity ?? ""}
          options={[
            { value: "", label: t("career.cards.allRarities") },
            ...rarities.map((value) => ({ value, label: `${value} · ${t(getCareerRarityKey(value))}` })),
          ]}
          onChange={(rarity) => onChange({ rarity })}
        />
      ) : (
        <CareerSelect
          label={t("career.cards.set")}
          value={filters.set}
          options={[{ value: "", label: t("library.allSets") }, ...sets.map((set) => ({ value: set, label: set }))]}
          onChange={(set) => onChange({ set })}
        />
      )}
      {isOpening ? (
        <button
          type="button"
          className="career-option"
          aria-pressed={Boolean(filters.onlyNew)}
          onClick={() => onChange({ onlyNew: !filters.onlyNew })}
        >
          {t("career.opening.newCard")}
        </button>
      ) : null}
      {!isOpening && !onlyOwned ? (
        <div className="career-options" data-columns="3" role="group" aria-label={t("career.cards.show")}>
          {Object.values(CareerCardFilter).map(({ value, labelKey }) => (
            <button
              key={value}
              type="button"
              className="career-option"
              aria-pressed={filters.show === value}
              onClick={() => onChange({ show: value })}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      ) : null}
      <div className="career-card-colors" role="group" aria-label={t("career.cards.color")}>
        {COLOR_KEYS.map((color) => {
          const count = counted.filter((card) => hasColor({ card, color })).length;
          const isOn = filters.color === color;
          return (
            <button
              key={color}
              type="button"
              className="career-option"
              aria-label={`${t(`game.color.${color}`)}: ${count}`}
              title={t(`game.color.${color}`)}
              aria-pressed={isOn}
              style={{ "--card-color": COLORS[color].base } as CSSProperties}
              onClick={() => onChange({ color: isOn ? "" : color })}
            >
              <i aria-hidden="true" />
              <small>{count}</small>
            </button>
          );
        })}
      </div>
    </>
  );
}

type HasColorParams = { card: CardDefinition; color: string };

function hasColor({ card, color }: HasColorParams): boolean {
  return card.colors.some((entry) => entry === color);
}
