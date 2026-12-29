import type { SdfBounds } from "@/career/journey/trail/bake/sdf/SdfShape";

export function mergeSdfBounds(entries: readonly SdfBounds[]): SdfBounds {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const entry of entries) {
    for (let axis = 0; axis < 3; axis += 1) {
      low[axis] = Math.min(low[axis]!, entry.low[axis]!);
      high[axis] = Math.max(high[axis]!, entry.high[axis]!);
    }
  }
  return { low, high };
}
