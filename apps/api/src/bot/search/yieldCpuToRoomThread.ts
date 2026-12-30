import { setPriority } from "node:os";

const BACKGROUND_THREAD_NICENESS = 10;

export function yieldCpuToRoomThread(): void {
  if (process.platform !== "linux") {
    return;
  }
  try {
    setPriority(BACKGROUND_THREAD_NICENESS);
  } catch (error) {
    process.stderr.write(`[backgroundWorker] could not lower thread priority: ${String(error)}\n`);
  }
}
