import { useEffect } from "react";
import { startInputLoop } from "@/game/input/startInputLoop";

const PASSIVE_KEYS = new Set(["Tab", "Shift", "Control", "Alt", "Meta"]);

export function useIntroSkip(onSkip: () => void): void {
  useEffect(() => {
    const skipOnKey = (event: KeyboardEvent) => {
      if (PASSIVE_KEYS.has(event.key)) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      onSkip();
    };
    const loop = startInputLoop({
      attributes: [],
      onCommand: onSkip,
      onScroll: () => undefined,
      onChange: () => undefined,
    });
    window.addEventListener("keydown", skipOnKey, true);
    return () => {
      loop.stop();
      window.removeEventListener("keydown", skipOnKey, true);
    };
  }, [onSkip]);
}
