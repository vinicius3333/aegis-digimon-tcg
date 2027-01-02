import { mergeSdfBounds } from "@/career/journey/trail/bake/sdf/mergeSdfBounds";
import type { SdfBounds, SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Axis = "x" | "y" | "z";

type Params = { shape: SdfShape; axis: Axis; angle: number; pivot: TrailVector };

const PLANES: Readonly<Record<Axis, readonly [number, number]>> = { x: [1, 2], y: [2, 0], z: [0, 1] };

export function turnSdfShape({ shape, axis, angle, pivot }: Params): SdfShape {
  const [first, second] = PLANES[axis];
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  function turnPoint(point: TrailVector): TrailVector {
    const turned: [number, number, number] = [point[0], point[1], point[2]];
    const across = point[first]! - pivot[first]!;
    const along = point[second]! - pivot[second]!;
    turned[first] = pivot[first]! + cosine * across - sine * along;
    turned[second] = pivot[second]! + sine * across + cosine * along;
    return turned;
  }
  const { low, high } = shape.bounds;
  const corners: SdfBounds[] = Array.from({ length: 8 }, (_, index) => {
    const corner = turnPoint([
      index & 1 ? high[0] : low[0],
      index & 2 ? high[1] : low[1],
      index & 4 ? high[2] : low[2],
    ]);
    return { low: corner, high: corner };
  });
  const scratch: [number, number, number] = [0, 0, 0];
  return {
    measure: (x, y, z) => {
      scratch[0] = x;
      scratch[1] = y;
      scratch[2] = z;
      const across = scratch[first]! - pivot[first]!;
      const along = scratch[second]! - pivot[second]!;
      scratch[first] = pivot[first]! + cosine * across + sine * along;
      scratch[second] = pivot[second]! - sine * across + cosine * along;
      return shape.measure(scratch[0], scratch[1], scratch[2]);
    },
    bounds: mergeSdfBounds(corners),
  };
}
