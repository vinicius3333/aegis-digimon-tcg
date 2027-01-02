import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { centre: TrailVector; towards: TrailVector; radius: number; half: number };

export function createCollarShape({ centre, towards, radius, half }: Params): SdfShape {
  const length = Math.hypot(towards[0] - centre[0], towards[1] - centre[1], towards[2] - centre[2]) || 1;
  const [axisX, axisY, axisZ] = [0, 1, 2].map((axis) => (towards[axis]! - centre[axis]!) / length) as [
    number,
    number,
    number,
  ];
  const reach = Math.hypot(radius, half);
  return {
    measure: (x, y, z) => {
      const [offsetX, offsetY, offsetZ] = [x - centre[0], y - centre[1], z - centre[2]] as const;
      const along = offsetX * axisX + offsetY * axisY + offsetZ * axisZ;
      const across = Math.sqrt(Math.max(0, offsetX ** 2 + offsetY ** 2 + offsetZ ** 2 - along ** 2));
      return Math.max(across - radius, Math.abs(along) - half);
    },
    bounds: {
      low: [centre[0] - reach, centre[1] - reach, centre[2] - reach],
      high: [centre[0] + reach, centre[1] + reach, centre[2] + reach],
    },
  };
}
