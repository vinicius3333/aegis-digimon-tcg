import type { Profiler } from "node:inspector";
import { Session } from "node:inspector/promises";
import { setTimeout as sleep } from "node:timers/promises";

let capturing = false;

export async function captureCpuProfile(durationMs: number): Promise<Profiler.Profile | undefined> {
  if (capturing) return undefined;
  capturing = true;
  const session = new Session();
  try {
    session.connect();
    await session.post("Profiler.enable");
    await session.post("Profiler.start");
    await sleep(durationMs);
    const { profile } = await session.post("Profiler.stop");
    return profile;
  } finally {
    session.disconnect();
    capturing = false;
  }
}
