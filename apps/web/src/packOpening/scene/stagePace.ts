import { useSyncExternalStore } from "react";

const SAMPLE_SECONDS = 1;
const SLOW_FRAME_SECONDS = 0.022;

const listeners = new Set<() => void>();
let frames = 0;
let seconds = 0;
let isSlow = false;

function record(frameSeconds: number): void {
  if (seconds >= SAMPLE_SECONDS) {
    return;
  }
  frames += 1;
  seconds += frameSeconds;
  if (seconds >= SAMPLE_SECONDS && seconds / frames > SLOW_FRAME_SECONDS) {
    isSlow = true;
    for (const listener of listeners) {
      listener();
    }
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getIsSlow(): boolean {
  return isSlow;
}

export const stagePace = {
  record,
  getIsSlow,
  useIsSlow: () => useSyncExternalStore(subscribe, getIsSlow),
};
