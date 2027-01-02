import { useSyncExternalStore } from "react";

const storageKey = "aegis.career.padVibration";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(storageKey) !== "false";
  } catch {
    return true;
  }
}

let isOn = read();

function isEnabled(): boolean {
  return isOn;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const padVibrationPreference = {
  isEnabled,
  toggle() {
    isOn = !isOn;
    try {
      localStorage.setItem(storageKey, String(isOn));
    } catch {
      isOn = read();
    }
    for (const listener of listeners) {
      listener();
    }
  },
  useEnabled() {
    return useSyncExternalStore(subscribe, isEnabled, isEnabled);
  },
};
