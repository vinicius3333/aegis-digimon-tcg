import { formatBanlistDate, type DeckFormat } from "@aegis/shared/deckFormat";
import { getCareerFormatLabel } from "@/career/getCareerFormatLabel";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { useTranslation } from "@/i18n/useTranslation";
import { BanlistTooltip } from "@/screens/BanlistTooltip";
import "@/screens/deckFormatSelector.css";

type Props = { formats: readonly DeckFormat[]; value: DeckFormat; onChange: (format: DeckFormat) => void };

export function CareerFormatField({ formats, value, onChange }: Props) {
  const { t } = useTranslation();
  const date = value === "standard" ? t("deckFormat.current") : formatBanlistDate(value);
  return (
    <div className="card-filter-group">
      <div className="card-filter-label">{t("deckFormat.label")}</div>
      {formats.length === 1 ? (
        <span>{getCareerFormatLabel({ format: value, t })}</span>
      ) : (
        <CareerSelect
          label={t("deckFormat.label")}
          value={value}
          options={formats.map((format) => ({ value: format, label: getCareerFormatLabel({ format, t }) }))}
          onChange={(format) => onChange(format as DeckFormat)}
        />
      )}
      <BanlistTooltip key={value} format={value} label={t("deckFormat.banlistHint", { date })} />
    </div>
  );
}
