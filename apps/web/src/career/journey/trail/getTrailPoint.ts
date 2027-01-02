import type { TrailPoint } from "@/career/journey/trail/TrailLayout";
import { trailPathShape } from "@/career/journey/trail/trailPathShape";

type Params = { distance: number };

export function getTrailPoint({ distance }: Params): TrailPoint {
  const swing = Math.cos((Math.PI * distance) / trailPathShape.stopGap) * trailPathShape.swing;
  return {
    x: swing + Math.sin(distance * 0.11) * 0.5,
    y: distance * 0.028 + 1.1e-6 * distance ** 3,
    z: -distance,
  };
}
