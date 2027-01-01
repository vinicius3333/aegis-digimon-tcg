import { useEffect, useState } from "react";

const RETRY_DELAY_MS = 1200;
const RETRY_LIMIT = 8;

type Params = { isMissing: boolean; onReload: () => Promise<unknown> };

export function useArenaMatchWait({ isMissing, onReload }: Params): boolean {
  const [attempts, setAttempts] = useState(0);
  const isWaiting = isMissing && attempts < RETRY_LIMIT;

  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    const timer = setTimeout(() => {
      void onReload().then(() => setAttempts((count) => count + 1));
    }, RETRY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isWaiting, attempts, onReload]);

  return isWaiting;
}
