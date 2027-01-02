import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";

const REACH = 4;
const STEP = 0.1;

type Params = { x: number; distance: number };

export function getTrailEdgeDistance({ x, distance }: Params): number {
  let nearest = Infinity;
  for (let offset = -REACH; offset <= REACH; offset += STEP) {
    nearest = Math.min(nearest, (getTrailPoint({ distance: distance + offset }).x - x) ** 2 + offset * offset);
  }
  return Math.sqrt(nearest);
}
