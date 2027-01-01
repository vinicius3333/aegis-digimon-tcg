import { useSyncExternalStore } from "react";
import { ArenaGamepadLayout } from "@/game/input/ArenaGamepadLayout";
import type { ArenaInputDevice } from "@/game/input/ArenaInputDevice";

type Layout = (typeof ArenaGamepadLayout)[keyof typeof ArenaGamepadLayout];

type ActiveDevice = { device: ArenaInputDevice | undefined; layout: Layout };

const listeners = new Set<() => void>();
let active: ActiveDevice = { device: undefined, layout: ArenaGamepadLayout.XBOX };

function get(): ActiveDevice {
  return active;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const careerPadDevice = {
  get,
  set({ device, layout = active.layout }: { device: ArenaInputDevice | undefined; layout?: Layout }) {
    if (active.device === device && active.layout === layout) {
      return;
    }
    active = { device, layout };
    for (const listener of listeners) {
      listener();
    }
  },
  useActive() {
    return useSyncExternalStore(subscribe, get, get);
  },
};
