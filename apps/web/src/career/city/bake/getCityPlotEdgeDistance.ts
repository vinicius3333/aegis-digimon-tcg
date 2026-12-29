import { cityBuildings } from "@/career/city/bake/cityBuildings";
import { cityLots } from "@/career/city/places/cityLots";

type Params = { x: number; z: number };

const plots = cityLots.filter(({ id }) => id in cityBuildings).map(({ plot }) => plot);

export function getCityPlotEdgeDistance({ x, z }: Params): number {
  return Math.min(
    ...plots.map(({ low, high }) => {
      const across = Math.max(low[0] - x, x - high[0]);
      const along = Math.max(low[1] - z, z - high[1]);
      return across > 0 && along > 0 ? Math.hypot(across, along) : Math.abs(Math.max(across, along));
    }),
  );
}
