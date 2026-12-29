const REACH_PERCENT = 34;

type Params = { x: number; box: { left: number; width: number } };

export function getShineShift({ x, box }: Params): string {
  const share = Math.max(-1, Math.min(1, ((x - box.left) / box.width) * 2 - 1)) || 0;
  return `${(share * REACH_PERCENT).toFixed(1)}%`;
}
