import type { SdfBounds } from "@/career/journey/trail/bake/sdf/SdfShape";

type Params = { bounds: SdfBounds; margin: number };

export function growSdfBounds({ bounds: { low, high }, margin }: Params): SdfBounds {
  return {
    low: [low[0] - margin, low[1] - margin, low[2] - margin],
    high: [high[0] + margin, high[1] + margin, high[2] + margin],
  };
}
