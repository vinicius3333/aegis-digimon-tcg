import { useSyncExternalStore } from "react";
import { arenaInputPreference } from "@/game/input/arenaInputPreference";

function subscribe(listener: () => void) {
  function onConnect() {
    arenaInputPreference.startWithGamepad();
  }
  const unsubscribe = arenaInputPreference.subscribe(listener);
  window.addEventListener("gamepadconnected", onConnect);
  return () => {
    unsubscribe();
    window.removeEventListener("gamepadconnected", onConnect);
  };
}

export function useArenaInputEnabled() {
  return useSyncExternalStore(subscribe, arenaInputPreference.isEnabled, () => false);
}
