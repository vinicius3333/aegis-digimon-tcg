import type { TrailMotion } from "@/career/journey/trail/TrailMotion";

type Params = { start: number; target: number };

export function createTrailMotion({ start, target }: Params): TrailMotion {
  return { target, current: start, touchedAt: performance.now(), wake: () => undefined };
}
