import { useEffect, useRef, useState } from "react";
import { getCountUpValue } from "@/career/result/getCountUpValue";
import { motionPreference } from "@/design/motion/motionPreference";

const DURATION_MS = 700;
const lastAmounts = new Map<string, number>();

type Params = { target: number; name?: string; delay?: number; isSettled?: boolean };

export function useCountUp({ target, name, delay = 0, isSettled = false }: Params): number {
  const isReduced = motionPreference.useReduced();
  const isInstant = isReduced || isSettled;
  const [value, setValue] = useState(() => (name ? (lastAmounts.get(name) ?? target) : 0));
  const shown = useRef(value);

  useEffect(() => {
    if (name) {
      lastAmounts.set(name, target);
    }
    if (isInstant) {
      shown.current = target;
      return;
    }
    const from = shown.current;
    const startedAt = performance.now() + delay;
    let frame = requestAnimationFrame(step);

    function step(now: number) {
      shown.current = getCountUpValue({ from, target, elapsed: now - startedAt, duration: DURATION_MS });
      setValue(shown.current);
      if (now - startedAt < DURATION_MS) {
        frame = requestAnimationFrame(step);
      }
    }

    return () => cancelAnimationFrame(frame);
  }, [target, name, delay, isInstant]);

  return isInstant ? target : value;
}
