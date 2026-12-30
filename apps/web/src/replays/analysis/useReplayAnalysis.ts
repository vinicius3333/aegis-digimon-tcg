import { useCallback, useEffect, useState } from "react";
import type { ReplayAnalysisReport } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { ReplayAnalysisStatus } from "@aegis/shared/replays/analysis/ReplayAnalysisStatus";
import { AccountApiError } from "@/account/client";
import type { TranslationKey } from "@/i18n/translationTypes";
import { replayAnalysisApi } from "@/replays/analysis/replayAnalysisApi";

type Params = { matchId: string; enabled: boolean };

export type ReplayAnalysisState = {
  report?: ReplayAnalysisReport;
  error?: TranslationKey;
  starting: boolean;
  start: () => Promise<void>;
};

const POLL_MS = 3000;
const ERROR_KEYS: Partial<Record<string, TranslationKey>> = {
  job_in_progress: "replayAnalysis.request.jobInProgress",
  daily_limit: "replayAnalysis.request.dailyLimit",
  queue_full: "replayAnalysis.request.queueFull",
  record_unavailable: "replayAnalysis.unavailable",
};

function getErrorKey(error: unknown): TranslationKey {
  const code = error instanceof AccountApiError ? error.code : undefined;
  return ERROR_KEYS[code ?? ""] ?? "replayAnalysis.request.failed";
}

function isActive(report: ReplayAnalysisReport | undefined): boolean {
  return Object.values(ReplayAnalysisStatus).some((entry) => entry.value === report?.status && entry.isActive);
}

export function useReplayAnalysis({ matchId, enabled }: Params): ReplayAnalysisState {
  const [report, setReport] = useState<ReplayAnalysisReport>();
  const [error, setError] = useState<TranslationKey>();
  const [starting, setStarting] = useState(false);
  const polling = isActive(report);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let active = true;
    const load = async () => {
      const next = await replayAnalysisApi.get(matchId).catch(() => undefined);
      if (active && next !== undefined) {
        setReport(next);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [enabled, matchId]);

  useEffect(() => {
    if (!polling) {
      return;
    }
    let active = true;
    const timer = setInterval(async () => {
      const next = await replayAnalysisApi.get(matchId).catch(() => undefined);
      if (active && next !== undefined) {
        setReport(next);
      }
    }, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [matchId, polling]);

  const start = useCallback(async () => {
    setError(undefined);
    setStarting(true);
    try {
      setReport(await replayAnalysisApi.start(matchId));
    } catch (failure) {
      setError(getErrorKey(failure));
    } finally {
      setStarting(false);
    }
  }, [matchId]);

  return { report, error, starting, start };
}
