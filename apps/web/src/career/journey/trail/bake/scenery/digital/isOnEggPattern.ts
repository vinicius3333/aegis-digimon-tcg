import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SPOTS = 5;

type Params = { position: TrailVector; base: TrailVector; height: number; pattern: EggPattern };

export function isOnEggPattern({ position, base, height, pattern }: Params): boolean {
  const rise = (position[1] - base[1]) / height;
  const turn = Math.atan2(position[0] - base[0], position[2] - base[2]) / (Math.PI * 2);
  if (pattern === EggPattern.BANDS.value) {
    return Math.abs(rise - 0.3) < 0.055 || Math.abs(rise - 0.62) < 0.055;
  }
  if (pattern === EggPattern.ZIGZAG.value) {
    const zig = Math.abs(((((turn * 7) % 1) + 1) % 1) - 0.5) * 0.34;
    return Math.abs(rise - 0.4 - zig) < 0.06;
  }
  const row = Math.round((rise - 0.24) / 0.26);
  const across = turn * SPOTS + (row % 2) * 0.5;
  const reach = Math.hypot((across - Math.round(across)) * 0.95, (rise - 0.24 - row * 0.26) * 2.1);
  return row >= 0 && row < 3 && reach < 0.21;
}
