import { SplatModel } from "@/career/journey/trail/splat/SplatModel";

export const acaciaShapes = {
  [SplatModel.ACACIA_WIDE.value]: { height: 5.2, radius: 2.9, lean: 0.5, phase: 0.8 },
  [SplatModel.ACACIA_YOUNG.value]: { height: 3.4, radius: 1.8, lean: -0.35, phase: 3.1 },
} as const;
