import type { SplatMotes } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; height: number; color: number; width?: number };

export function getDataColumn({ at: [x, y, z], height, color, width = 0.22 }: Params): SplatMotes {
  return {
    kind: SplatKind.RISE.value,
    count: Math.round(height * 5),
    low: [x - width, y, z - width],
    high: [x + width, y + height * 0.35, z + width],
    color,
    size: 0.1,
    amount: Math.min(6, height),
  };
}
