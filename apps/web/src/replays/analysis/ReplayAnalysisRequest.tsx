import { ReplayAnalysisFailure } from "@aegis/shared/replays/analysis/ReplayAnalysisFailure";
import { ReplayAnalysisStatus } from "@aegis/shared/replays/analysis/ReplayAnalysisStatus";
import { Button } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";
import type { TranslationKey } from "@/i18n/translationTypes";
import type { ReplayAnalysisState } from "@/replays/analysis/useReplayAnalysis";

type Props = { analysis: ReplayAnalysisState };

const FAILURE_KEYS = {
  rulesChanged: "replayAnalysis.request.rulesChanged",
  unreadable: "replayAnalysis.request.unreadable",
  interrupted: "replayAnalysis.request.interrupted",
  timedOut: "replayAnalysis.request.timedOut",
} as const satisfies Record<ReplayAnalysisFailure, TranslationKey>;

export function ReplayAnalysisRequest({ analysis }: Props) {
  const { t } = useTranslation();
  const { report, error, starting, start } = analysis;
  if (
    report === undefined ||
    report.status === ReplayAnalysisStatus.UNAVAILABLE.value ||
    report.status === ReplayAnalysisStatus.COMPLETED.value
  ) {
    return null;
  }
  const failure = Object.values(ReplayAnalysisFailure).find((entry) => entry.value === report.failure);
  const canStart = report.status === ReplayAnalysisStatus.AVAILABLE.value || failure?.canRetry === true;

  function getMessage(): string {
    if (report!.status === ReplayAnalysisStatus.QUEUED.value) {
      return t("replayAnalysis.request.queued");
    }
    if (report!.status === ReplayAnalysisStatus.RUNNING.value) {
      return t("replayAnalysis.request.running", { rated: report!.ratedDecisions, total: report!.totalDecisions });
    }
    return t(failure === undefined ? "replayAnalysis.request.help" : FAILURE_KEYS[failure.value]);
  }

  return (
    <div className="replay-analysis__request">
      <p role="status">{getMessage()}</p>
      {report.status === ReplayAnalysisStatus.RUNNING.value ? (
        <progress value={report.ratedDecisions} max={Math.max(1, report.totalDecisions)} aria-hidden="true" />
      ) : null}
      {canStart ? (
        <Button size="sm" variant="primary" disabled={starting} onClick={() => void start()}>
          {t(failure === undefined ? "replayAnalysis.request.start" : "replayAnalysis.request.retry")}
        </Button>
      ) : null}
      {error === undefined ? null : <p role="alert">{t(error)}</p>}
    </div>
  );
}
