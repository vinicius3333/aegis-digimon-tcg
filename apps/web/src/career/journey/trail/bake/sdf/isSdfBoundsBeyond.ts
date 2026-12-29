import type { SdfBounds } from "@/career/journey/trail/bake/sdf/SdfShape";

type Params = { bounds: SdfBounds; x: number; y: number; z: number; reach: number };

export function isSdfBoundsBeyond({ bounds: { low, high }, x, y, z, reach }: Params): boolean {
  const gapX = Math.max(low[0] - x, x - high[0], 0);
  const gapY = Math.max(low[1] - y, y - high[1], 0);
  const gapZ = Math.max(low[2] - z, z - high[2], 0);
  const gap = gapX * gapX + gapY * gapY + gapZ * gapZ;
  return gap > 0 && (reach <= 0 || gap >= reach * reach);
}
