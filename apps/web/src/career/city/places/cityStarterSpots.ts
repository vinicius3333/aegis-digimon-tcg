import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const STAGE: TrailVector = [0, 0, 3];

export const cityStarterSpots = {
  stage: STAGE,
  height: 0.55,
  front: { x: 0, z: 0, radius: 1.85 },
  sides: [
    { x: -3.45, z: -1.3, radius: 1.35 },
    { x: 3.45, z: -1.3, radius: 1.35 },
  ],
} as const;
