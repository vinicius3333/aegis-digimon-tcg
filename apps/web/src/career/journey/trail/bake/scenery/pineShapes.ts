import { SplatModel } from "@/career/journey/trail/splat/SplatModel";

export const pineShapes = {
  [SplatModel.PINE_TALL.value]: { height: 6.2, radius: 1.75, tiers: 5, phase: 0.4, isSnowy: false },
  [SplatModel.PINE_WIDE.value]: { height: 5, radius: 1.95, tiers: 4, phase: 2.1, isSnowy: false },
  [SplatModel.PINE_YOUNG.value]: { height: 3.1, radius: 1.2, tiers: 3, phase: 4.3, isSnowy: false },
  [SplatModel.SNOW_PINE_TALL.value]: { height: 6, radius: 1.7, tiers: 5, phase: 1.2, isSnowy: true },
  [SplatModel.SNOW_PINE_YOUNG.value]: { height: 3.4, radius: 1.3, tiers: 3, phase: 5.2, isSnowy: true },
} as const;
