import { useEffect, useState } from "react";
import type { DeckPerformanceRecord } from "@aegis/shared/decks/DeckPerformanceRecord";
import { accountApi } from "@/account/client";

export type SavedDeckPerformance = ReadonlyMap<string, DeckPerformanceRecord>;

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
          setPerformance(new Map(records.map((record) => [record.deckId, record])));
        }
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [enabled]);

  return enabled ? performance : undefined;
}
