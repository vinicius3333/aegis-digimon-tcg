import { CardKind } from "@aegis/shared/schema/enums";
import { cardListColors } from "@/customCards/lab/workspace/cardListColors";
import { cardListLevels } from "@/customCards/lab/workspace/cardListLevels";
import { CardListOrder } from "@/customCards/lab/workspace/CardListOrder";
import type { CardListView } from "@/customCards/lab/workspace/CardListView";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { view: CardListView; onChange: (view: CardListView) => void };

export function CardListControls({ view, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <div className="cc-workspace-cards__selects">
      <ListSelect
        label={t("cardLab.workspace.sort")}
        value={view.order}
        options={[
          { value: CardListOrder.NUMBER.value, label: t("cardLab.workspace.sortNumber") },
          { value: CardListOrder.NAME.value, label: t("cardLab.workspace.sortName") },
          { value: CardListOrder.COLOR.value, label: t("cardLab.workspace.sortColor") },
          { value: CardListOrder.LEVEL.value, label: t("cardLab.workspace.sortLevel") },
          { value: CardListOrder.KIND.value, label: t("cardLab.workspace.sortKind") },
        ]}
        onChange={(order) => onChange({ ...view, order })}
      />
      <ListSelect
        label={t("cardLab.workspace.byColor")}
        value={view.color}
        options={[
          { value: undefined, label: t("customCards.editor.evo.allColors") },
          ...cardListColors.map((color) => ({ value: color, label: t(`game.color.${color}`) })),
        ]}
        onChange={(color) => onChange({ ...view, color })}
      />
      <ListSelect
        label={t("cardLab.workspace.byKind")}
        value={view.kind}
        options={[
          { value: undefined, label: t("cardLab.workspace.allKinds") },
          ...Object.values(CardKind).map((kind) => ({ value: kind, label: t(`library.kind.${kind}`) })),
        ]}
        onChange={(kind) => onChange({ ...view, kind })}
      />
      <ListSelect
        label={t("cardLab.workspace.byLevel")}
        value={view.level}
        options={[
          { value: undefined, label: t("cardLab.workspace.allLevels") },
          ...cardListLevels.map((level) => ({ value: level, label: t("cardLab.workspace.level", { level }) })),
          { value: "none" as const, label: t("customCards.editor.details.noLevel") },
        ]}
        onChange={(level) => onChange({ ...view, level })}
      />
    </div>
  );
}

type ListSelectProps<Value> = {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

function ListSelect<Value extends string | number | undefined>({
  label,
  value,
  options,
  onChange,
}: ListSelectProps<Value>) {
  return (
    <select
      className="aegis-field__control"
      aria-label={label}
      value={options.findIndex((option) => option.value === value)}
      onChange={(event) => onChange(options[Number(event.target.value)]!.value)}
    >
      {options.map((option, index) => (
        <option key={option.label} value={index}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
