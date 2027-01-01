import { useEffect, useState } from "react";
import { playSound } from "@/design/sound";

const SECOND_MS = 1000;
const LAST_SECONDS = 5;

type Params = { seconds: number | undefined; isStopped: boolean };

export function usePerkCountdown({ seconds, isStopped }: Params): number | undefined {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (isStopped || seconds === undefined) {
      return;
    }
    const endsAt = performance.now() + seconds * SECOND_MS;
    setLeft(seconds);
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((endsAt - performance.now()) / SECOND_MS));
      setLeft(next);
      if (next > 0 && next <= LAST_SECONDS) {
        playSound("timerTick");
      }
      if (next === 0) {
        window.clearInterval(timer);
      }
    }, SECOND_MS);
    return () => window.clearInterval(timer);
  }, [seconds, isStopped]);

  return left;
}
