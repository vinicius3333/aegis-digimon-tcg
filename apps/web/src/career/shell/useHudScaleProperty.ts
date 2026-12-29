import { useLayoutEffect } from "react";
import { useHudScale } from "@/career/shell/useHudScale";

export function useHudScaleProperty(): void {
  const scale = useHudScale();

  useLayoutEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--hud-scale", String(scale));
    return () => {
      style.removeProperty("--hud-scale");
    };
  }, [scale]);
}
