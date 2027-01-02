import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { getRamp } from "@/career/journey/trail/bake/region/getRamp";

type Params = { x: number; z: number };

export function getCityHeight({ x, z }: Params): number {
  const aside = getRamp({ from: 14, to: 32, value: Math.abs(x) });
  const beyond = getRamp({ from: 33, to: 52, value: -z });
  const roll = getSplatNoise({ x: x * 0.13, y: 4, z: z * 0.13 });
  const grain = getSplatNoise({ x: x * 2.6, y: 5, z: z * 2.6 }) * 0.012;
  return grain + Math.max(aside * (0.6 + roll * 2.4), beyond * (0.8 + roll * 2.2));
}
