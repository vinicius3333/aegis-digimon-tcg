import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { useTranslation } from "@/i18n/useTranslation";
import { getReplayDecisionOptionLabel } from "@/replays/analysis/getReplayDecisionOptionLabel";

type Props = { decision: ReplayDecisionPoint };

export function ReplayLineHeading({ decision }: Props) {
  const { t } = useTranslation();
  const option = getReplayDecisionOptionLabel({ option: decision.options[decision.bestOption!]!, t });
  return (
    <div className="replay-line" role="status">
      <h1>{t("replayAnalysis.line.title", { option })}</h1>
      <p>{t("replayAnalysis.line.note")}</p>
    </div>
  );
}
