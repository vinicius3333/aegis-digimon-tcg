type Params = { from: number; to: number; value: number };

export function getRamp({ from, to, value }: Params): number {
  const amount = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return amount * amount * (3 - 2 * amount);
}
