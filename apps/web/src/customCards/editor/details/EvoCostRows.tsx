import type { EvoCost } from "@aegis/shared/cards/types";
import type { CustomCardFactsProblem } from "@aegis/shared/customCards/CustomCardFactsProblem";
import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";
import type { CardColor } from "@aegis/shared/schema/enums";
import { FieldProblem } from "@/customCards/editor/details/FieldProblem";
import { getFactsProblem } from "@/customCards/editor/details/getFactsProblem";
import { getFactsProblemMessage } from "@/customCards/editor/details/getFactsProblemMessage";
import { groupEvoCostRows, type EvoCostRow } from "@/customCards/editor/details/groupEvoCostRows";
import { Stepper } from "@/customCards/editor/details/Stepper";
import { evoCostColors } from "@/customCards/face/evoCostColors";
import { Icons } from "@/design/icons";
import { Button, IconButton } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  costs: readonly EvoCost[];
  colors: readonly CardColor[];
  level: number;
  problems: readonly CustomCardFactsProblem[];
  onChange: (costs: EvoCost[]) => void;
};

const ALL_COLORS = "ALL";
const LEVELS = Array.from(
  { length: customCardLimits.evoLevelMax - customCardLimits.evoLevelMin + 1 },
  (_, offset) => customCardLimits.evoLevelMin + offset,
);

export function EvoCostRows({ costs, colors, level, problems, onChange }: Props) {
  const { t } = useTranslation();

  function addCost() {
    const free = [level, ...LEVELS]
      .flatMap((choice) => [...colors, ...evoCostColors].map((color) => ({ color, level: choice })))
      .find((choice) => !costs.some((cost) => cost.color === choice.color && cost.level === choice.level));
    if (free) {
      const memoryCost = costs.filter((cost) => cost.level === free.level).at(-1)?.memoryCost ?? 2;
      onChange([...costs, { ...free, memoryCost }]);
    }
  }

  function replaceRow(row: EvoCostRow, change: Partial<Omit<EvoCostRow, "start">>) {
    const { colors: nextColors, level: nextLevel, memoryCost } = { ...row, ...change };
    onChange([
      ...costs.slice(0, row.start),
      ...nextColors.map((color) => ({ color, level: nextLevel, memoryCost })),
      ...costs.slice(row.start + row.colors.length),
    ]);
  }

  return (
    <div className="cc-evo-costs">
      {groupEvoCostRows(costs).map((row, position) => (
        <fieldset key={position}>
          <legend className="aegis-sr-only">{t("customCards.editor.evo.row", { number: position + 1 })}</legend>
          <label className="aegis-field">
            <span className="aegis-field__label">{t("customCards.editor.evo.from")}</span>
            <select
              className="aegis-field__control"
              value={row.colors.length > 1 ? ALL_COLORS : row.colors[0]}
              onChange={(event) =>
                replaceRow(row, {
                  colors: event.target.value === ALL_COLORS ? evoCostColors : [event.target.value as CardColor],
                })
              }
            >
              <option value={ALL_COLORS}>{t("customCards.editor.evo.allColors")}</option>
              {evoCostColors.map((color) => (
                <option key={color} value={color}>
                  {t(`game.color.${color}`)}
                </option>
              ))}
            </select>
          </label>
          <Stepper
            label={t("customCards.editor.details.level")}
            value={row.level}
            min={customCardLimits.evoLevelMin}
            max={customCardLimits.evoLevelMax}
            onChange={(nextLevel) => replaceRow(row, { level: nextLevel })}
          />
          <Stepper
            label={t("customCards.editor.evo.cost")}
            value={row.memoryCost}
            min={0}
            max={customCardLimits.evoMemoryCostMax}
            onChange={(memoryCost) => replaceRow(row, { memoryCost })}
          />
          <IconButton
            variant="ghost"
            label={t("customCards.editor.evo.remove", { number: position + 1 })}
            onClick={() => replaceRow(row, { colors: [] })}
          >
            <Icons.X size={18} />
          </IconButton>
          <FieldProblem
            message={getFactsProblemMessage({
              problem: row.colors
                .map((_, offset) => getFactsProblem({ problems, field: "evoCosts", index: row.start + offset }))
                .find((problem) => problem !== undefined),
              t,
            })}
          />
        </fieldset>
      ))}
      {costs.length < customCardLimits.evoCostsMax ? (
        <Button variant="secondary" size="sm" icon={Icons.Plus} onClick={addCost}>
          {t("customCards.editor.evo.add")}
        </Button>
      ) : null}
    </div>
  );
}
