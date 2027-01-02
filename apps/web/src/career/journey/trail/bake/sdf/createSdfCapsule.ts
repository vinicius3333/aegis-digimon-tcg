import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { from: TrailVector; to: TrailVector; radius: number; endRadius?: number };

export function createSdfCapsule({ from, to, radius, endRadius = radius }: Params): SdfShape {
  const alongX = to[0] - from[0];
  const alongY = to[1] - from[1];
  const alongZ = to[2] - from[2];
  const squared = alongX * alongX + alongY * alongY + alongZ * alongZ || 1e-9;
  const reach = Math.max(radius, endRadius);
  return {
    measure: (x, y, z) => {
      const offsetX = x - from[0];
      const offsetY = y - from[1];
      const offsetZ = z - from[2];
      const travel = Math.min(1, Math.max(0, (offsetX * alongX + offsetY * alongY + offsetZ * alongZ) / squared));
      return (
        Math.sqrt(
          (offsetX - alongX * travel) ** 2 + (offsetY - alongY * travel) ** 2 + (offsetZ - alongZ * travel) ** 2,
        ) -
        (radius + (endRadius - radius) * travel)
      );
    },
    bounds: {
      low: [Math.min(from[0], to[0]) - reach, Math.min(from[1], to[1]) - reach, Math.min(from[2], to[2]) - reach],
      high: [Math.max(from[0], to[0]) + reach, Math.max(from[1], to[1]) + reach, Math.max(from[2], to[2]) + reach],
    },
  };
}
