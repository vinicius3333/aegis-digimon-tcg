import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";

const AMBIENT_FRAME_MILLISECONDS = 33;
const IDLE_MILLISECONDS = 120000;

type Params = { motion: TrailMotion; reducedMotion: boolean };

export function useAmbientFrames({ motion, reducedMotion }: Params): void {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    motion.wake = () => invalidate();
    invalidate();
    return () => {
      motion.wake = () => undefined;
    };
  }, [motion, invalidate]);

  useEffect(() => {
    if (reducedMotion) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      const isIdle = performance.now() - motion.touchedAt > IDLE_MILLISECONDS;
      if (document.visibilityState === "visible" && !isIdle) {
        invalidate();
      }
    }, AMBIENT_FRAME_MILLISECONDS);
    return () => window.clearInterval(timer);
  }, [motion, reducedMotion, invalidate]);
}
