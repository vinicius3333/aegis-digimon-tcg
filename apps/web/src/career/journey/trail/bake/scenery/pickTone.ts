import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { tones: readonly number[]; position: TrailVector; frequency: number };

export function pickTone({ tones, position, frequency }: Params): number {
  const noise = getSplatNoise({ x: position[0] * frequency, y: position[1] * frequency, z: position[2] * frequency });
  if (noise > 0.66) {
    return tones[2] ?? tones[0]!;
  }
  return noise < 0.36 ? (tones[1] ?? tones[0]!) : tones[0]!;
}
