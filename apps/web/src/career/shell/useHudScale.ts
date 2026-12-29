import { useSyncExternalStore } from "react";
import { getHudScale } from "@/career/shell/getHudScale";

export function useHudScale(): number {
  return useSyncExternalStore(subscribe, readScale);
}

function subscribe(listener: () => void) {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

function readScale() {
  return getHudScale({ width: window.innerWidth, height: window.innerHeight });
}
