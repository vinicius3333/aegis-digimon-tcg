import { PACK_TEAR_TIMELINE } from "@/packOpening/scene/packTearTimeline";

export function getPackTearProgress(elapsed: number): number {
  const share = Math.max(0, Math.min(1, elapsed / PACK_TEAR_TIMELINE.tearSeconds));
  return share * share * (3 - 2 * share);
}
