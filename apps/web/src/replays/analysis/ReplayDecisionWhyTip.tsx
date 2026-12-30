import type { ReplayDecisionOption, ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { HelpTip } from "@/design/HelpTip";
import { useTranslation } from "@/i18n/useTranslation";
import type { Translate } from "@/i18n/translationTypes";
import { buildDecisionExplanation } from "@/replays/analysis/buildDecisionExplanation";
import { getReplayDecisionOptionLabel } from "@/replays/analysis/getReplayDecisionOptionLabel";
import { getReplayFactorLine } from "@/replays/analysis/getReplayFactorLine";

type Props = { decision: ReplayDecisionPoint };
function getEstimate({ option, t }: { option: ReplayDecisionOption; t: Translate }): string {
  return t("replayAnalysis.why.estimate", {
    option: getReplayDecisionOptionLabel({ option, t }),
    value: Math.round((option.value ?? 0) * 100),
    margin: Math.round((option.margin ?? 0) * 100),
    samples: option.samples ?? 0,
  });
}

export function ReplayDecisionWhyTip({ decision }: Props) {
  const { locale, t } = useTranslation();
  const explanation = buildDecisionExplanation({ decision });
  if (explanation === undefined) {
    return null;
  }
  const { chosen, reference, referenceIsBest, factors } = explanation;
  return (
    <HelpTip label={t("replayAnalysis.why.title")}>
      <strong>{t("replayAnalysis.why.title")}</strong>
      <p>
        {t(referenceIsBest ? "replayAnalysis.why.compareBest" : "replayAnalysis.why.compareRunnerUp", {
          option: getReplayDecisionOptionLabel({ option: reference, t }),
        })}
      </p>
      {factors.length === 0 ? (
        <p>{t("replayAnalysis.why.noFactors")}</p>
      ) : (
        <ul className="replay-analysis__why">
          {factors.map((entry) => (
            <li key={entry.factor}>{getReplayFactorLine({ entry, reference, chosen, locale, t })}</li>
          ))}
        </ul>
      )}
      <p className="replay-analysis__tip-note">{getEstimate({ option: chosen, t })}</p>
      <p className="replay-analysis__tip-note">{getEstimate({ option: reference, t })}</p>
      <p className="replay-analysis__tip-note">{t("replayAnalysis.qualityNote")}</p>
    </HelpTip>
  );
}
