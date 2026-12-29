import type { CityPoint } from "@/career/city/places/CityLot";

export type GroundStrip = { points: readonly CityPoint[]; halfWidth: number };

export function createStripGap(strips: readonly GroundStrip[]): (x: number, z: number) => number {
  const pieces = strips.flatMap(({ points, halfWidth }) =>
    points.slice(points.length > 1 ? 1 : 0).map(([toX, toZ], index) => {
      const [fromX, fromZ] = points[index]!;
      const alongX = toX - fromX;
      const alongZ = toZ - fromZ;
      return { fromX, fromZ, alongX, alongZ, length: alongX ** 2 + alongZ ** 2 || 1, halfWidth };
    }),
  );
  return (x, z) => {
    let nearest = Infinity;
    for (const { fromX, fromZ, alongX, alongZ, length, halfWidth } of pieces) {
      const travel = Math.min(1, Math.max(0, ((x - fromX) * alongX + (z - fromZ) * alongZ) / length));
      const acrossX = x - fromX - alongX * travel;
      const acrossZ = z - fromZ - alongZ * travel;
      nearest = Math.min(nearest, Math.sqrt(acrossX * acrossX + acrossZ * acrossZ) - halfWidth);
    }
    return nearest;
  };
}
