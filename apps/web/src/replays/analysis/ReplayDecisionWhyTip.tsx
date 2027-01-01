import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { HelpTip } from "@/design/HelpTip";
import { useTranslation } from "@/i18n/useTranslation";
import type { TranslationKey } from "@/i18n/translationTypes";
import { buildDecisionExplanation } from "@/replays/analysis/buildDecisionExplanation";
import { getReplayChoiceChanges } from "@/replays/analysis/getReplayChoiceChanges";
import { getReplayDecisionOptionLabel } from "@/replays/analysis/getReplayDecisionOptionLabel";

type Props = { decision: ReplayDecisionPoint };

export function ReplayDecisionWhyTip({ decision }: Props) {
  const { t } = useTranslation();
  const explanation = buildDecisionExplanation({ decision });
  if (explanation === undefined) {
    return null;
  }
  const { chosen, reference, referenceIsBest } = explanation;
  const { gains, costs } = getReplayChoiceChanges({ explanation });
  const [better, other] = referenceIsBest ? [reference, chosen] : [chosen, reference];

  function renderChanges({
    title,
    changes,
    kind,
  }: {
    title: string;
    changes: TranslationKey[];
    kind: "gain" | "cost";
  }) {
    if (changes.length === 0) {
      return null;
    }
    return (
      <>
        <p className="replay-analysis__why-title">{title}</p>
        <ul className="replay-analysis__why" data-kind={kind} aria-label={title}>
          {changes.map((change) => (
            <li key={change}>{t(change)}</li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <HelpTip label={t("replayAnalysis.why.title")}>
      <strong>{t("replayAnalysis.why.title")}</strong>
      <p>
        {t(referenceIsBest ? "replayAnalysis.why.prefersOther" : "replayAnalysis.why.prefersChoice", {
          option: getReplayDecisionOptionLabel({ option: reference, t }),
        })}
      </p>
      {gains.length + costs.length === 0 ? <p>{t("replayAnalysis.why.same")}</p> : null}
      {renderChanges({ title: t("replayAnalysis.why.gains"), changes: gains, kind: "gain" })}
      {renderChanges({ title: t("replayAnalysis.why.costs"), changes: costs, kind: "cost" })}
      <p>
        {t("replayAnalysis.why.winChance", {
          better: Math.round((better.value ?? 0) * 100),
          other: Math.round((other.value ?? 0) * 100),
        })}
      </p>
      <p className="replay-analysis__tip-note">
        {t("replayAnalysis.why.samples", { samples: Math.max(better.samples ?? 0, other.samples ?? 0) })}
      </p>
    </HelpTip>
  );
}
