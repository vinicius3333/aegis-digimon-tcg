import type { CustomSetCard } from "@aegis/shared/customCards/CustomSetContracts";
import { CardKind } from "@aegis/shared/schema/enums";
import { cardListColors } from "@/customCards/lab/workspace/cardListColors";
import { cardListLevels } from "@/customCards/lab/workspace/cardListLevels";
import { hasNoPrintedLevel } from "@/customCards/lab/workspace/hasNoPrintedLevel";
import { COLORS, colorKey } from "@/design/theme";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/lab/workspace/workspace.css";

type Props = { cards: readonly CustomSetCard[] };

type BreakdownRow = { label: string; count: number; color?: string };

export function SetBreakdown({ cards }: Props) {
  const { t } = useTranslation();
  const count = (matches: (facts: CustomSetCard["facts"]) => boolean) =>
    cards.filter(({ facts }) => matches(facts)).length;
  const groups: { title: string; rows: BreakdownRow[] }[] = [
    {
      title: t("cardLab.workspace.byColor"),
      rows: cardListColors.map((color) => ({
        label: t(`game.color.${color}`),
        count: count(({ colors }) => colors.includes(color)),
        color: COLORS[colorKey(color)].base,
      })),
    },
    {
      title: t("cardLab.workspace.byLevel"),
      rows: [
        ...cardListLevels.map((level) => ({
          label: t("cardLab.workspace.level", { level }),
          count: count((facts) => facts.level === level),
        })),
        {
          label: t("customCards.editor.details.noLevel"),
          count: count(hasNoPrintedLevel),
        },
      ],
    },
    {
      title: t("cardLab.workspace.byKind"),
      rows: Object.values(CardKind).map((kind) => ({
        label: t(`library.kind.${kind}`),
        count: count((facts) => facts.kind === kind),
      })),
    },
  ];
  const highestCount = Math.max(1, ...groups.flatMap(({ rows }) => rows.map((row) => row.count)));
  return (
    <section className="cc-breakdown">
      <h2>{t("cardLab.workspace.breakdown")}</h2>
      {groups.map(({ title, rows }) => (
        <section key={title}>
          <h3>{title}</h3>
          <dl>
            {rows
              .filter((row) => row.count > 0)
              .map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>
                    <i style={{ width: `${(row.count / highestCount) * 88}%`, background: row.color }} />
                    <b>{row.count}</b>
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </section>
  );
}
