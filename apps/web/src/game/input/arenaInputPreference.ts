const storageKey = "aegis.arena.input";

const listeners = new Set<() => void>();

function read(): boolean | undefined {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === null ? undefined : saved === "true";
  } catch {
    return undefined;
  }
}

let choice = read();
let isGamepadInUse = false;

function persist(next: boolean) {
  try {
    localStorage.setItem(storageKey, String(next));
  } catch {
    return;
  }
}

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

export const arenaInputPreference = {
  isEnabled() {
    return choice ?? isGamepadInUse;
  },
  setEnabled(next: boolean) {
    choice = next;
    persist(next);
    notify();
  },
  startWithGamepad() {
    if (!isGamepadInUse) {
      isGamepadInUse = true;
      notify();
    }
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
