import type { RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";

type Params = { path: readonly RegionPoint[]; x: number; along: number };

export function getPathReach({ path, x, along }: Params): number {
  return Math.min(
    ...path.slice(1).map((to, index) => {
      const from = path[index]!;
      const alongX = to[0] - from[0];
      const alongDistance = to[1] - from[1];
      const length = alongX ** 2 + alongDistance ** 2;
      const travel = Math.min(1, Math.max(0, ((x - from[0]) * alongX + (along - from[1]) * alongDistance) / length));
      return Math.hypot(x - from[0] - alongX * travel, along - from[1] - alongDistance * travel);
    }),
  );
}
