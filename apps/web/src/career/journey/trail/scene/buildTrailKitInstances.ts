import { getTrailLampSpot } from "@/career/journey/trail/getTrailLampSpot";
import type { SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";
import { trailStateColors } from "@/career/journey/trail/trailStateColors";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";

const PLAIN = "#ffffff";

export type TrailKitInstance = SplatPlacement & { tint: string };

type Params = {
  layout: TrailLayout;
  states: readonly TrailStopState[];
  placements: readonly SplatPlacement[];
  theme: TrailSceneThemeEntry;
};

export function buildTrailKitInstances({ layout, states, placements, theme }: Params): TrailKitInstance[] {
  const rims: Record<TrailStopState, string> = {
    [TrailStopState.BEATEN.value]: trailStateColors.beaten,
    [TrailStopState.CURRENT.value]: trailStateColors.current,
    [TrailStopState.OPEN.value]: theme.rimOpen,
    [TrailStopState.LOCKED.value]: theme.rimLocked,
  };
  const atStops = layout.stops.flatMap((stop) => {
    const state = states[stop.index] ?? TrailStopState.LOCKED.value;
    const scale = stop.foe.boss ? trailStopShape.bossScale : 1;
    const instances: TrailKitInstance[] = [
      { model: SplatModel.PEDESTAL.value, position: [stop.x, stop.y, stop.z], scale, tint: rims[state] },
      {
        model: SplatModel.LAMP_POST.value,
        position: getTrailLampSpot(stop),
        scale: 1,
        tint: PLAIN,
      },
    ];
    if (state === TrailStopState.BEATEN.value) {
      instances.push({
        model: SplatModel.FLAG.value,
        position: [stop.x - 2.6 * scale, stop.y, stop.z - 0.4],
        scale: 1,
        tint: rims[state],
      });
    }
    if (state === TrailStopState.CURRENT.value) {
      instances.push({
        model: SplatModel.MARKER.value,
        position: [stop.x - 2.25 * scale, stop.y, stop.z + 0.7],
        scale: 1.1,
        tint: rims[state],
      });
    }
    return instances;
  });
  return [...atStops, ...placements.map((placement) => ({ ...placement, tint: PLAIN }))];
}
