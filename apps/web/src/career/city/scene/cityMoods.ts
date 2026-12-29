import type { TrailMood } from "@/career/journey/trail/TrailMood";
import { trailMoods } from "@/career/journey/trail/trailMoods";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";

const calm = { gridAmount: 0.1, mistStrength: 0.3, dataAmount: 0.4 } as const;

export const cityMoods: Readonly<Record<TrailSceneTheme, TrailMood>> = {
  [TrailSceneTheme.DAY.value]: { ...trailMoods[TrailSceneTheme.DAY.value]["native-forest"]!, ...calm },
  [TrailSceneTheme.DUSK.value]: {
    ...trailMoods[TrailSceneTheme.DUSK.value]["native-forest"]!,
    ...calm,
    night: [0.5, 0.58, 0.9],
  },
};
