import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { centre: TrailVector; half: number; edge: number };

export function createSdfBoxFrame({ centre, half, edge }: Params): SdfShape {
  return {
    measure: (x, y, z) => {
      const outer = [x, y, z].map((value, axis) => Math.abs(value - centre[axis]!) - half) as [number, number, number];
      const inner = outer.map((value) => Math.abs(value + edge) - edge) as [number, number, number];
      return Math.min(
        ...[0, 1, 2].map((axis) => {
          const sides = [0, 1, 2].map((other) => (other === axis ? outer[other]! : inner[other]!));
          return Math.hypot(...sides.map((side) => Math.max(side, 0))) + Math.min(Math.max(...sides), 0);
        }),
      );
    },
    bounds: {
      low: [centre[0] - half, centre[1] - half, centre[2] - half],
      high: [centre[0] + half, centre[1] + half, centre[2] + half],
    },
  };
}
