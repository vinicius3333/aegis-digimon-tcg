import type { CareerState } from "@aegis/shared/career/CareerContracts";
import { useCallback, useEffect, useState } from "react";
import { careerApi } from "@/career/careerApi";
import { getCareerErrorKey } from "@/career/getCareerErrorKey";
import type { TranslationKey } from "@/i18n/translationTypes";

type Params = { enabled: boolean };

export type RunCareerAction = <Result extends CareerState>(
  action: () => Promise<Result>,
) => Promise<Result | undefined>;

export function useCareer({ enabled }: Params) {
  const [state, setState] = useState<CareerState>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<TranslationKey>();
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await careerApi.load();
      setState(next);
      setLoadFailed(false);
      return next;
    } catch {
      setLoadFailed(true);
      return undefined;
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      void load();
    }
  }, [enabled, load]);

  const run = useCallback<RunCareerAction>(
    async (action) => {
      setBusy(true);
      setError(undefined);
      try {
        const next = await action();
        setState(next);
        return next;
      } catch (cause) {
        setError(getCareerErrorKey(cause));
        void load();
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [load],
  );

  const clearError = useCallback(() => setError(undefined), []);

  return { state, loadFailed, error, busy, load, run, clearError };
}
