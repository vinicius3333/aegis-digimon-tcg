import { useSyncExternalStore } from "react";

type Option = "skipAnimations" | "foil";
type Options = Readonly<Record<Option, boolean>>;

const STORAGE_KEY = "aegis.career.opening";
const defaults: Options = { skipAnimations: false, foil: true };
const listeners = new Set<() => void>();

let current = readOptions();

function readOptions(): Options {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    const saved = typeof stored === "object" && stored !== null ? (stored as Partial<Options>) : {};
    return {
      skipAnimations: saved.skipAnimations === true,
      foil: saved.foil !== false,
    };
  } catch {
    return defaults;
  }
}

function toggle(option: Option): void {
  current = { ...current, [option]: !current[option] };
  save();
  for (const listener of listeners) {
    listener();
  }
}

function save(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    return;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const openingPreference = {
  toggle,
  useOptions: () => useSyncExternalStore(subscribe, () => current),
};
