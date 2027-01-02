import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { position: TrailVector; frequency: TrailVector; width: number };

export function isOnCrack({ position, frequency, width }: Params): boolean {
  const noise = getSplatNoise({
    x: position[0] * frequency[0] + 31,
    y: position[1] * frequency[1] + 17,
    z: position[2] * frequency[2] + 5,
  });
  return Math.abs(noise - 0.5) < width;
}
