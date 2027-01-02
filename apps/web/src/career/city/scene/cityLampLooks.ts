import type { SplatLampLook } from "@/career/journey/trail/scene/SplatLampLook";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";

export const cityLampLooks: Readonly<Record<TrailSceneTheme, SplatLampLook>> = {
  [TrailSceneTheme.DAY.value]: TrailSceneTheme.DAY,
  [TrailSceneTheme.DUSK.value]: { lampLight: [1.08, 0.94, 0.7], lampStrength: 0.8 },
};
