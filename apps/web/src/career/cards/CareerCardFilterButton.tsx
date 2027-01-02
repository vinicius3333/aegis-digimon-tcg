import { useState } from "react";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterFields } from "@/career/cards/CareerCardFilterFields";
import type { CareerCardFilterProps } from "@/career/cards/CareerCardFilterProps";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = CareerCardFilterProps & { shownCount: number };

export function CareerCardFilterButton({ shownCount, ...fields }: Props) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { set, color, rarity, onlyNew, show } = fields.filters;
  const activeCount = [set, color, rarity, onlyNew, show !== CareerCardFilter.ALL.value].filter(Boolean).length;
  const close = () => setIsOpen(false);
  return (
    <>
      <button
        type="button"
        className="career-icon-button career-filter-button"
        aria-label={activeCount > 0 ? `${t("mobile.filters")} (${activeCount})` : t("mobile.filters")}
        aria-haspopup="dialog"
        onClick={() => {
          playSound("nav");
          setIsOpen(true);
        }}
      >
        <HudIcon name="filter" size={26} />
        {activeCount > 0 ? <span className="career-count">{activeCount}</span> : null}
      </button>
      {isOpen ? (
        <CareerDialog className="career-card-filter" title={t("mobile.filters")} onClose={close}>
          <CareerCardFilterFields {...fields} />
          <CareerButton isMain onClick={close}>
            {t("mobile.applyFilters", { count: shownCount })}
          </CareerButton>
        </CareerDialog>
      ) : null}
    </>
  );
}
