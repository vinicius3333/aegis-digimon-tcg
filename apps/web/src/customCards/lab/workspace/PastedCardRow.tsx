import { useId } from "react";
import { pastedFieldKeys } from "@/customCards/editor/details/pastedFieldKeys";
import { getScriptProblemMessage } from "@/customCards/editor/effects/getScriptProblemMessage";
import type { PastedCard } from "@/customCards/lab/workspace/PastedCard";
import { PastedLines } from "@/customCards/lab/workspace/PastedLines";
import type { COLOR_KEYS } from "@/design/theme";
import type { Translate } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { card: PastedCard; isIncluded: boolean; onToggle: () => void };

function getFactsSummary({ facts, t }: { facts: PastedCard["facts"]; t: Translate }): string {
  const { kind, colors = [], level, playCost, dp, optionName } = facts;
  const costKey = optionName === undefined ? pastedFieldKeys.playCost : "library.rowUseCost";
  return [
    kind && t(`library.kind.${kind}`),
    colors.map((color) => t(`game.color.${color as (typeof COLOR_KEYS)[number]}`)).join("/"),
    level !== undefined && `Lv.${level}`,
    playCost !== undefined && `${t(costKey)} ${playCost}`,
    dp !== undefined && `${dp} ${t(pastedFieldKeys.dp)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function PastedCardRow({ card, isIncluded, onToggle }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const { facts, completeFacts, missingFields, unplacedLines, script, scriptProblems = [] } = card;
  const problemTexts = scriptProblems.map((problem) => getScriptProblemMessage({ problem, t }));
  const missingLabels =
    card.refusedPaths ?? missingFields.map((field) => t(pastedFieldKeys[field as keyof typeof pastedFieldKeys]));
  return (
    <li data-left-out={!isIncluded || undefined}>
      <label>
        <input
          type="checkbox"
          checked={isIncluded}
          disabled={!completeFacts}
          aria-labelledby={`${id}-name`}
          aria-describedby={`${id}-summary`}
          onChange={onToggle}
        />
        <b id={`${id}-name`}>{facts.name ?? t("customCards.name.unnamedCard")}</b>
        <span id={`${id}-summary`}>
          {getFactsSummary({ facts, t })}
          {script === undefined ? null : ` · ${t("cardLab.pasteCards.script")}`}
          {missingLabels.length > 0 ? (
            <em>
              {[t("cardLab.pasteCards.missing", { fields: missingLabels.join(", ") }), ...problemTexts].join(". ")}
            </em>
          ) : null}
        </span>
      </label>
      <PastedLines
        title={t("cardLab.pasteCards.unplaced", { count: unplacedLines.length })}
        lines={unplacedLines}
        isOpen={!completeFacts}
      />
      <PastedLines
        title={t("cardLab.pasteCards.scriptProblems", { count: problemTexts.length })}
        lines={completeFacts ? problemTexts : []}
        isOpen
      />
    </li>
  );
}
