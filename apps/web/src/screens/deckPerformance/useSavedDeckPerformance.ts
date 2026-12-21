import { useEffect, useState } from "react";
import type { MatchWinRate } from "@aegis/shared/replays";
import { accountApi } from "@/account/client";

export type SavedDeckPerformance = ReadonlyMap<string, MatchWinRate>;

type Params = { enabled: boolean };

export function useSavedDeckPerformance({ enabled }: Params): SavedDeckPerformance | undefined {
  const [performance, setPerformance] = useState<SavedDeckPerformance>();

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let current = true;
    accountApi
      .savedDeckPerformance()
      .then((records) => {
        if (current) {
          setPerformance(new Map(records.map((record) => [record.deckId, record.stats])));
        }
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [enabled]);

  return enabled ? performance : undefined;
}
