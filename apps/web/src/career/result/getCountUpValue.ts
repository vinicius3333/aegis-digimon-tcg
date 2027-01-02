type Params = { from?: number; target: number; elapsed: number; duration: number };

export function getCountUpValue({ from = 0, target, elapsed, duration }: Params): number {
  const share = Math.min(1, Math.max(0, elapsed / duration));
  return Math.round(from + (target - from) * (1 - (1 - share) ** 3));
}
