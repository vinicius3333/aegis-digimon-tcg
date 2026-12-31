import { AppmonGrade } from "@aegis/shared/customCards/AppmonGrade";
import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";
import type { GradeEvoCost } from "@aegis/shared/customCards/GradeEvoCost";
import { Stepper } from "@/customCards/editor/details/Stepper";
import { Icons } from "@/design/icons";
import { Button, IconButton } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { cost: GradeEvoCost | undefined; onChange: (cost: GradeEvoCost | undefined) => void };

const DEFAULT_COST: GradeEvoCost = { grade: AppmonGrade.STANDARD.value, memoryCost: 2 };

export function GradeEvoCostRow({ cost, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <div className="cc-evo-costs">
      {cost ? (
        <fieldset>
          <legend className="aegis-sr-only">{t("customCards.editor.evo.grade")}</legend>
          <label className="aegis-field">
            <span className="aegis-field__label">{t("customCards.editor.evo.grade")}</span>
            <select
              className="aegis-field__control"
              value={cost.grade}
              onChange={(event) => onChange({ ...cost, grade: event.target.value as AppmonGrade })}
            >
              {Object.values(AppmonGrade).map(({ value }) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <Stepper
            label={t("customCards.editor.evo.cost")}
            value={cost.memoryCost}
            min={0}
            max={customCardLimits.evoMemoryCostMax}
            onChange={(memoryCost) => onChange({ ...cost, memoryCost })}
          />
          <IconButton
            variant="ghost"
            label={t("customCards.editor.evo.removeGrade")}
            onClick={() => onChange(undefined)}
          >
            <Icons.X size={18} />
          </IconButton>
        </fieldset>
      ) : (
        <Button variant="secondary" size="sm" icon={Icons.Plus} onClick={() => onChange(DEFAULT_COST)}>
          {t("customCards.editor.evo.addGrade")}
        </Button>
      )}
    </div>
  );
}
